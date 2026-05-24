const { z } = require('zod');

const createChannelSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional().default(''),
  isPrivate: z.boolean().optional().default(false),
  memberIds: z.array(z.string()).optional().default([]),
});

const updateChannelSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(300).optional(),
});

const attachmentSchema = z.object({
  url: z.string().url(),
  name: z.string().max(255).optional(),
  mimeType: z.string().max(120).optional(),
  size: z.number().int().nonnegative().optional(),
  kind: z.string().max(20).optional(),
  publicId: z.string().max(200).optional(),
  storage: z.string().max(20).optional(),
});

const sendMessageSchema = z
  .object({
    content: z.string().trim().max(10_000).optional().default(''),
    replyTo: z.string().optional().nullable(),
    attachments: z.array(attachmentSchema).max(5).optional().default([]),
  })
  .refine((data) => data.content.length > 0 || data.attachments.length > 0, {
    message: 'Message must have content or attachments',
  });

const editMessageSchema = z.object({
  content: z.string().trim().min(1).max(10_000),
});

const reactionSchema = z.object({
  emoji: z.string().min(1).max(16),
});

const dmSchema = z.object({
  workspaceId: z.string().min(1),
  userId: z.string().min(1),
});

module.exports = {
  createChannelSchema,
  updateChannelSchema,
  sendMessageSchema,
  editMessageSchema,
  reactionSchema,
  dmSchema,
};
