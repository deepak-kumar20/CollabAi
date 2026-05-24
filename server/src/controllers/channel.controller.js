const mongoose = require("mongoose");

const Channel = require("../models/Channel.model");
const Message = require("../models/Message.model");
const Workspace = require("../models/Workspace.model");
const User = require("../models/User.model");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");
const { workspaceRoom, userRoom } = require("../sockets/presence");

const ROLE_RANK = { viewer: 0, member: 1, admin: 2, owner: 3 };

function emitChannelEvent(req, event, channel) {
  const io = req.app?.get("io");
  if (!io || !channel) return;

  const workspaceId = channel.workspace.toString();
  const payload = { workspaceId, channel };

  if (channel.type === "dm" || channel.isPrivate) {
    const memberIds = (channel.members || []).map((m) =>
      (m?._id || m).toString(),
    );
    memberIds.forEach((id) => io.to(userRoom(id)).emit(event, payload));
    return;
  }

  io.to(workspaceRoom(workspaceId)).emit(event, payload);
}

function emitChannelDeleted(req, channel) {
  const io = req.app?.get("io");
  if (!io || !channel) return;

  const workspaceId = channel.workspace.toString();
  const payload = {
    workspaceId,
    channelId: channel._id.toString(),
    type: channel.type,
    isPrivate: channel.isPrivate,
  };

  if (channel.type === "dm" || channel.isPrivate) {
    const memberIds = (channel.members || []).map((m) =>
      (m?._id || m).toString(),
    );
    memberIds.forEach((id) =>
      io.to(userRoom(id)).emit("channel:deleted", payload),
    );
    return;
  }

  io.to(workspaceRoom(workspaceId)).emit("channel:deleted", payload);
}

async function loadWorkspaceMembership(workspaceId, userId) {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) throw ApiError.notFound("Workspace not found");
  const member = workspace.findMember(userId);
  if (!member)
    throw ApiError.forbidden("You are not a member of this workspace");
  return { workspace, role: member.role };
}

async function loadChannelForUser(channelId, userId) {
  if (!mongoose.isValidObjectId(channelId))
    throw ApiError.badRequest("Invalid channel id");
  const channel = await Channel.findById(channelId);
  if (!channel) throw ApiError.notFound("Channel not found");
  const { role } = await loadWorkspaceMembership(channel.workspace, userId);
  // Private channels and DMs require explicit membership
  if (
    (channel.isPrivate || channel.type === "dm") &&
    !channel.hasMember(userId)
  ) {
    throw ApiError.forbidden("You are not a member of this channel");
  }
  return { channel, role };
}

const listByWorkspace = asyncHandler(async (req, res) => {
  await loadWorkspaceMembership(req.params.workspaceId, req.user.id);

  const channels = await Channel.find({
    workspace: req.params.workspaceId,
    type: "channel",
    $or: [{ isPrivate: false }, { members: req.user.id }],
  })
    .select("name description isPrivate members lastMessageAt createdAt")
    .sort({ name: 1 });

  const dms = await Channel.find({
    workspace: req.params.workspaceId,
    type: "dm",
    members: req.user.id,
  })
    .populate("members", "name email avatar")
    .sort({ lastMessageAt: -1, createdAt: -1 });

  return ok(res, { channels, dms });
});

const createChannel = asyncHandler(async (req, res) => {
  const { workspace, role } = await loadWorkspaceMembership(
    req.params.workspaceId,
    req.user.id,
  );
  if (ROLE_RANK[role] < ROLE_RANK.member) {
    throw ApiError.forbidden("Viewers cannot create channels");
  }

  const { name, description, isPrivate, memberIds } = req.body;

  const existing = await Channel.findOne({
    workspace: workspace._id,
    type: "channel",
    name,
  });
  if (existing)
    throw ApiError.conflict("A channel with that name already exists");

  // Members are workspace members; for public channel, default everyone implicit
  let members = [];
  if (isPrivate) {
    members = Array.from(new Set([req.user.id, ...memberIds]));
  }

  const channel = await Channel.create({
    workspace: workspace._id,
    type: "channel",
    name,
    description,
    isPrivate,
    members,
    createdBy: req.user.id,
  });

  emitChannelEvent(req, "channel:created", channel);

  return created(res, { channel }, "Channel created");
});

const getChannel = asyncHandler(async (req, res) => {
  const { channel } = await loadChannelForUser(req.params.id, req.user.id);
  const populated = await channel.populate("members", "name email avatar");
  return ok(res, { channel: populated });
});

const updateChannel = asyncHandler(async (req, res) => {
  const { channel } = await loadChannelForUser(req.params.id, req.user.id);
  if (channel.type === "dm") throw ApiError.badRequest("DMs cannot be renamed");
  if (typeof req.body.name === "string") channel.name = req.body.name;
  if (typeof req.body.description === "string")
    channel.description = req.body.description;
  await channel.save();
  emitChannelEvent(req, "channel:updated", channel);
  return ok(res, { channel }, "Channel updated");
});

const removeChannel = asyncHandler(async (req, res) => {
  const { channel } = await loadChannelForUser(req.params.id, req.user.id);
  if (channel.type === "dm") throw ApiError.badRequest("DMs cannot be deleted");
  if (channel.createdBy && channel.createdBy.toString() !== req.user.id) {
    // Allow workspace admins too
    const { role } = await loadWorkspaceMembership(
      channel.workspace,
      req.user.id,
    );
    if (ROLE_RANK[role] < ROLE_RANK.admin) {
      throw ApiError.forbidden(
        "Only the creator or workspace admins can delete this channel",
      );
    }
  }
  await Message.deleteMany({ channel: channel._id });
  emitChannelDeleted(req, channel);
  await channel.deleteOne();
  return ok(res, null, "Channel deleted");
});

const joinChannel = asyncHandler(async (req, res) => {
  const { channel } = await loadChannelForUser(req.params.id, req.user.id);
  if (channel.type === "dm") throw ApiError.badRequest("Cannot join a DM");
  if (channel.isPrivate)
    throw ApiError.forbidden("Cannot self-join a private channel");
  if (!channel.hasMember(req.user.id)) {
    channel.members.push(req.user.id);
    await channel.save();
  }
  return ok(res, { channel }, "Joined");
});

const getOrCreateDM = asyncHandler(async (req, res) => {
  const { workspaceId, userId: otherUserId } = req.body;
  if (otherUserId === req.user.id)
    throw ApiError.badRequest("Cannot DM yourself");

  const { workspace } = await loadWorkspaceMembership(workspaceId, req.user.id);
  // Verify the other user is also in this workspace
  const otherInWs = workspace.findMember(otherUserId);
  if (!otherInWs)
    throw ApiError.badRequest("That user is not in this workspace");

  const otherUser =
    await User.findById(otherUserId).select("name email avatar");
  if (!otherUser) throw ApiError.notFound("User not found");

  const ids = [req.user.id, otherUserId].sort();
  let dm = await Channel.findOne({
    workspace: workspace._id,
    type: "dm",
    members: { $all: ids, $size: 2 },
  }).populate("members", "name email avatar");

  if (!dm) {
    dm = await Channel.create({
      workspace: workspace._id,
      type: "dm",
      members: ids,
      createdBy: req.user.id,
    });
    dm = await dm.populate("members", "name email avatar");
    emitChannelEvent(req, "channel:created", dm);
  }

  return ok(res, { channel: dm });
});

module.exports = {
  listByWorkspace,
  createChannel,
  getChannel,
  updateChannel,
  removeChannel,
  joinChannel,
  getOrCreateDM,
};
