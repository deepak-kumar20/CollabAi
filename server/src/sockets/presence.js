const Workspace = require("../models/Workspace.model");

/**
 * In-memory presence: userId -> Set<socketId>.
 * A user is "online" while at least one socket is connected.
 */
const onlineUsers = new Map();

function workspaceRoom(workspaceId) {
  return `ws:${workspaceId}`;
}

function userRoom(userId) {
  return `user:${userId}`;
}

function isOnline(userId) {
  return onlineUsers.has(userId.toString());
}

function listOnline() {
  return Array.from(onlineUsers.keys());
}

async function handleConnect(io, socket) {
  const userId = socket.user.id;
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  const sockets = onlineUsers.get(userId);
  const wasOffline = sockets.size === 0;
  sockets.add(socket.id);

  socket.join(userRoom(userId));

  // Join one room per workspace the user belongs to, so we can target broadcasts
  const workspaces = await Workspace.find({ "members.user": userId }).select(
    "_id",
  );
  workspaces.forEach((ws) => socket.join(workspaceRoom(ws._id)));

  if (wasOffline) {
    workspaces.forEach((ws) => {
      io.to(workspaceRoom(ws._id)).emit("presence:online", { userId });
    });
  }
}

async function handleDisconnect(io, socket) {
  const userId = socket.user.id;
  const sockets = onlineUsers.get(userId);
  if (!sockets) return;
  sockets.delete(socket.id);
  if (sockets.size > 0) return;

  onlineUsers.delete(userId);
  const workspaces = await Workspace.find({ "members.user": userId }).select(
    "_id",
  );
  workspaces.forEach((ws) => {
    io.to(workspaceRoom(ws._id)).emit("presence:offline", { userId });
  });
}

function registerPresenceHandlers(io, socket) {
  socket.on("presence:list", async ({ workspaceId }, ack) => {
    try {
      if (!workspaceId) throw new Error("workspaceId required");
      const ws = await Workspace.findById(workspaceId).select("members");
      if (!ws || !ws.findMember(socket.user.id)) {
        throw new Error("Not a workspace member");
      }
      const memberIds = ws.members.map((m) => m.user.toString());
      const onlineHere = memberIds.filter((id) => onlineUsers.has(id));
      ack?.({ ok: true, online: onlineHere });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });
}

module.exports = {
  workspaceRoom,
  userRoom,
  isOnline,
  listOnline,
  handleConnect,
  handleDisconnect,
  registerPresenceHandlers,
};
