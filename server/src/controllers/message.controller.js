const mongoose = require("mongoose");

const Message = require("../models/Message.model");
const Channel = require("../models/Channel.model");
const Workspace = require("../models/Workspace.model");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { ok, created } = require("../utils/ApiResponse");

async function loadChannelForUser(channelId, userId) {
  if (!mongoose.isValidObjectId(channelId))
    throw ApiError.badRequest("Invalid channel id");
  const channel = await Channel.findById(channelId);
  if (!channel) throw ApiError.notFound("Channel not found");
  const workspace = await Workspace.findById(channel.workspace).select(
    "members",
  );
  if (!workspace) throw ApiError.notFound("Workspace not found");
  const member = workspace.findMember(userId);
  if (!member) throw ApiError.forbidden("Not a workspace member");
  if (
    (channel.isPrivate || channel.type === "dm") &&
    !channel.hasMember(userId)
  ) {
    throw ApiError.forbidden("Not a channel member");
  }
  return { channel, role: member.role };
}

const listMessages = asyncHandler(async (req, res) => {
  const { channel } = await loadChannelForUser(
    req.params.channelId,
    req.user.id,
  );

  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const before = req.query.before;

  const filter = { channel: channel._id };
  if (before && mongoose.isValidObjectId(before)) {
    filter._id = { $lt: new mongoose.Types.ObjectId(before) };
  }

  const messages = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("sender", "name email avatar")
    .populate("deletedBy", "name email avatar")
    .populate({
      path: "replyTo",
      select: "content sender createdAt",
      populate: { path: "sender", select: "name avatar" },
    });

  const hasMore = messages.length > limit;
  const trimmed = hasMore ? messages.slice(0, limit) : messages;
  const nextCursor = hasMore ? trimmed[trimmed.length - 1]._id : null;

  return ok(res, {
    messages: trimmed.reverse(), // chronological in the response
    nextCursor,
    hasMore,
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const { channel } = await loadChannelForUser(
    req.params.channelId,
    req.user.id,
  );
  const { content, replyTo, attachments } = req.body;

  const msg = await Message.create({
    channel: channel._id,
    sender: req.user.id,
    content: content || "",
    attachments: attachments || [],
    replyTo: replyTo || null,
  });
  channel.lastMessageAt = new Date();
  await channel.save();

  const populated = await msg.populate("sender", "name email avatar");
  return created(res, { message: populated });
});

const editMessage = asyncHandler(async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg || msg.deletedAt) throw ApiError.notFound("Message not found");
  if (msg.sender.toString() !== req.user.id) {
    throw ApiError.forbidden("You can only edit your own messages");
  }
  msg.content = req.body.content;
  msg.editedAt = new Date();
  await msg.save();
  const populated = await msg.populate("sender", "name email avatar");
  return ok(res, { message: populated });
});

const deleteMessage = asyncHandler(async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg || msg.deletedAt) throw ApiError.notFound("Message not found");

  if (msg.sender.toString() !== req.user.id) {
    // Workspace admin can delete others' messages
    const channel = await Channel.findById(msg.channel).select("workspace");
    const workspace = await Workspace.findById(channel.workspace).select(
      "members",
    );
    const member = workspace?.findMember(req.user.id);
    if (!member || (member.role !== "admin" && member.role !== "owner")) {
      throw ApiError.forbidden("You can only delete your own messages");
    }
  }

  msg.deletedAt = new Date();
  msg.deletedBy = req.user.id;
  msg.content = "";
  msg.attachments = [];
  await msg.save();
  return ok(
    res,
    { messageId: msg._id, channelId: msg.channel },
    "Message deleted",
  );
});

const toggleReaction = asyncHandler(async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg || msg.deletedAt) throw ApiError.notFound("Message not found");

  const { emoji } = req.body;
  let reaction = msg.reactions.find((r) => r.emoji === emoji);

  if (!reaction) {
    msg.reactions.push({ emoji, users: [req.user.id] });
  } else {
    const userId = req.user.id;
    const idx = reaction.users.findIndex((u) => u.toString() === userId);
    if (idx >= 0) reaction.users.splice(idx, 1);
    else reaction.users.push(userId);
    // Clean up empty reactions
    msg.reactions = msg.reactions.filter((r) => r.users.length > 0);
  }

  await msg.save();
  return ok(res, { messageId: msg._id, reactions: msg.reactions });
});

module.exports = {
  listMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  toggleReaction,
};
