const express = require('express');
const rateLimit = require('express-rate-limit');

const controller = require('../controllers/ai.controller');
const validate = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  sendMessageSchema,
  renameConversationSchema,
  quickActionSchema,
} = require('../validators/ai.validator');

const router = express.Router();

router.use(requireAuth);

// Rate-limit AI requests separately (more aggressive)
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'AI rate limit reached. Please wait a minute.',
  },
});

router.get('/status', controller.status);

router.get('/conversations', controller.listConversations);
router.post('/conversations', controller.createConversation);
router.get('/conversations/:id', controller.getConversation);
router.patch(
  '/conversations/:id',
  validate(renameConversationSchema),
  controller.renameConversation
);
router.delete('/conversations/:id', controller.deleteConversation);

router.post(
  '/conversations/:id/messages',
  aiLimiter,
  validate(sendMessageSchema),
  controller.sendMessage
);

router.post('/quick', aiLimiter, validate(quickActionSchema), controller.quickAction);

module.exports = router;
