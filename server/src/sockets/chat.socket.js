const mongoose = require("mongoose");

const Channel = require("../models/Channel.model");
const Message = require("../models/Message.model");
const Workspace = require("../models/Workspace.model");

function channelRoom(channelId) {
  return `chan:${channelId}`;
}

async function userCanAccessChannel(channelId, userId) {
  if (!mongoose.isValidObjectId(channelId)) return null;
  const channel = await Channel.findById(channelId);
  if (!channel) return null;
  const workspace = await Workspace.findById(channel.workspace).select(
    "members",
  );
  if (!workspace || !workspace.findMember(userId)) return null;
  if (
    (channel.isPrivate || channel.type === "dm") &&
    !channel.hasMember(userId)
  )
    return null;
  return channel;
}

function registerChatHandlers(io, socket) {
  socket.on("chat:join", async ({ channelId }, ack) => {
    try {
      const channel = await userCanAccessChannel(channelId, socket.user.id);
      if (!channel) throw new Error("Access denied");
      socket.join(channelRoom(channelId));
      ack?.({ ok: true });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });

  socket.on("chat:leave", ({ channelId }) => {
    if (channelId) socket.leave(channelRoom(channelId));
  });

  socket.on(
    "chat:send",
    async ({ channelId, content, replyTo, attachments }, ack) => {
      try {
        const channel = await userCanAccessChannel(channelId, socket.user.id);
        if (!channel) throw new Error("Access denied");

        const text =
          typeof content === "string" ? content.slice(0, 10_000) : "";
        const files = Array.isArray(attachments) ? attachments.slice(0, 5) : [];
        if (!text.trim() && files.length === 0) {
          throw new Error("Empty message");
        }

        const msg = await Message.create({
          channel: channel._id,
          sender: socket.user.id,
          content: text,
          attachments: files,
          replyTo:
            replyTo && mongoose.isValidObjectId(replyTo) ? replyTo : null,
        });
        channel.lastMessageAt = new Date();
        await channel.save();

        const populated = await msg.populate("sender", "name email avatar");
        io.to(channelRoom(channelId)).emit("chat:message", {
          message: populated,
        });
        ack?.({ ok: true, message: populated });
      } catch (err) {
        console.error("[chat:send]", err.message);
        ack?.({ ok: false, error: err.message });
      }
    },
  );

  socket.on("chat:typing", async ({ channelId, isTyping }) => {
    if (!channelId) return;
    socket.to(channelRoom(channelId)).emit("chat:typing", {
      channelId,
      userId: socket.user.id,
      user: { id: socket.user.id, name: socket.user.name },
      isTyping: Boolean(isTyping),
    });
  });

  socket.on("chat:react", async ({ messageId, emoji }, ack) => {
    try {
      if (!mongoose.isValidObjectId(messageId)) throw new Error("Invalid id");
      const msg = await Message.findById(messageId);
      if (!msg || msg.deletedAt) throw new Error("Message not found");
      const channel = await userCanAccessChannel(msg.channel, socket.user.id);
      if (!channel) throw new Error("Access denied");

      const userId = socket.user.id;
      let reaction = msg.reactions.find((r) => r.emoji === emoji);
      if (!reaction) {
        msg.reactions.push({ emoji, users: [userId] });
      } else {
        const idx = reaction.users.findIndex((u) => u.toString() === userId);
        if (idx >= 0) reaction.users.splice(idx, 1);
        else reaction.users.push(userId);
        msg.reactions = msg.reactions.filter((r) => r.users.length > 0);
      }
      await msg.save();

      io.to(channelRoom(msg.channel)).emit("chat:reaction", {
        messageId: msg._id,
        reactions: msg.reactions,
      });
      ack?.({ ok: true });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });

  socket.on("chat:edit", async ({ messageId, content }, ack) => {
    try {
      if (!mongoose.isValidObjectId(messageId)) throw new Error("Invalid id");
      const msg = await Message.findById(messageId);
      if (!msg || msg.deletedAt) throw new Error("Message not found");
      if (msg.sender.toString() !== socket.user.id) {
        throw new Error("You can only edit your own messages");
      }
      msg.content = String(content || "").slice(0, 10_000);
      msg.editedAt = new Date();
      await msg.save();
      const populated = await msg.populate("sender", "name email avatar");
      io.to(channelRoom(msg.channel)).emit("chat:edit", { message: populated });
      ack?.({ ok: true });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });

  socket.on("chat:delete", async ({ messageId }, ack) => {
    try {
      if (!mongoose.isValidObjectId(messageId)) throw new Error("Invalid id");
      const msg = await Message.findById(messageId);
      if (!msg || msg.deletedAt) throw new Error("Message not found");
      const channel = await userCanAccessChannel(msg.channel, socket.user.id);
      if (!channel) throw new Error("Access denied");

      if (msg.sender.toString() !== socket.user.id) {
        const ws = await Workspace.findById(channel.workspace).select(
          "members",
        );
        const m = ws?.findMember(socket.user.id);
        if (!m || (m.role !== "admin" && m.role !== "owner")) {
          throw new Error("You can only delete your own messages");
        }
      }
      msg.deletedAt = new Date();
      msg.deletedBy = socket.user.id;
      msg.content = "";
      msg.attachments = [];
      await msg.save();
      io.to(channelRoom(msg.channel)).emit("chat:delete", {
        messageId: msg._id,
        channelId: msg.channel,
        deletedAt: msg.deletedAt,
        deletedBy: {
          _id: socket.user.id,
          name: socket.user.name,
          avatar: socket.user.avatar,
        },
      });
      ack?.({ ok: true });
    } catch (err) {
      ack?.({ ok: false, error: err.message });
    }
  });
}

module.exports = { registerChatHandlers };
