const { z } = require('zod');

const ACTIONS = ['summarize', 'improve', 'fix-grammar', 'generate', 'meeting-notes', 'task-list'];

const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(10_000),
});

const renameConversationSchema = z.object({
  title: z.string().trim().min(1).max(120),
});

const quickActionSchema = z.object({
  action: z.enum(ACTIONS),
  text: z.string().trim().min(1).max(20_000),
});

module.exports = { sendMessageSchema, renameConversationSchema, quickActionSchema, ACTIONS };
