const AIConversation = require('../models/AIConversation.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/ApiResponse');
const ai = require('../services/ai.service');

const MAX_HISTORY_FOR_CONTEXT = 20; // last N turns sent to the model

const status = asyncHandler(async (req, res) => {
  return ok(res, {
    enabled: ai.isEnabled(),
    provider: 'gemini',
    model: 'gemini-2.5-flash-lite',
  });
});

const listConversations = asyncHandler(async (req, res) => {
  const conversations = await AIConversation.find({ user: req.user.id })
    .select('title updatedAt createdAt messages')
    .sort({ updatedAt: -1 })
    .limit(100);

  const lite = conversations.map((c) => ({
    _id: c._id,
    title: c.title,
    updatedAt: c.updatedAt,
    createdAt: c.createdAt,
    messageCount: c.messages.length,
    preview: c.messages[0]?.content?.slice(0, 100) || '',
  }));

  return ok(res, { conversations: lite });
});

const createConversation = asyncHandler(async (req, res) => {
  const conv = await AIConversation.create({
    user: req.user.id,
    title: 'New chat',
    messages: [],
  });
  return created(res, { conversation: conv });
});

const getConversation = asyncHandler(async (req, res) => {
  const conv = await AIConversation.findOne({ _id: req.params.id, user: req.user.id });
  if (!conv) throw ApiError.notFound('Conversation not found');
  return ok(res, { conversation: conv });
});

const renameConversation = asyncHandler(async (req, res) => {
  const conv = await AIConversation.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { title: req.body.title },
    { new: true }
  );
  if (!conv) throw ApiError.notFound('Conversation not found');
  return ok(res, { conversation: conv });
});

const deleteConversation = asyncHandler(async (req, res) => {
  const result = await AIConversation.deleteOne({
    _id: req.params.id,
    user: req.user.id,
  });
  if (result.deletedCount === 0) throw ApiError.notFound('Conversation not found');
  return ok(res, null, 'Conversation deleted');
});

const sendMessage = asyncHandler(async (req, res) => {
  const conv = await AIConversation.findOne({ _id: req.params.id, user: req.user.id });
  if (!conv) throw ApiError.notFound('Conversation not found');

  const { content } = req.body;

  // Append user message
  conv.messages.push({ role: 'user', content });

  // Build context (cap to last N to keep token usage in check)
  const history = conv.messages.slice(-MAX_HISTORY_FOR_CONTEXT).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let replyText;
  try {
    replyText = await ai.chat(history);
  } catch (err) {
    // Don't persist failed turns
    conv.messages.pop();
    throw ApiError.badRequest(err.message || 'AI request failed');
  }

  conv.messages.push({ role: 'assistant', content: replyText });

  // Auto-generate title on first exchange
  const isFirstExchange = conv.messages.length === 2 && conv.title === 'New chat';
  if (isFirstExchange) {
    conv.title = await ai.generateTitle(content);
  }

  await conv.save();

  const userMsg = conv.messages[conv.messages.length - 2];
  const aiMsg = conv.messages[conv.messages.length - 1];

  return ok(res, {
    userMessage: userMsg,
    aiMessage: aiMsg,
    title: conv.title,
  });
});

const quickAction = asyncHandler(async (req, res) => {
  const { action, text } = req.body;
  try {
    const result = await ai.quickAction(action, text);
    return ok(res, { result, action });
  } catch (err) {
    throw ApiError.badRequest(err.message || 'AI request failed');
  }
});

module.exports = {
  status,
  listConversations,
  createConversation,
  getConversation,
  renameConversation,
  deleteConversation,
  sendMessage,
  quickAction,
};
