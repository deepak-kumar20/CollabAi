const { z } = require('zod');

const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional().default('Untitled'),
});

const updateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
});

module.exports = { createDocumentSchema, updateDocumentSchema };
