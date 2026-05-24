const express = require('express');

const channelCtrl = require('../controllers/channel.controller');
const messageCtrl = require('../controllers/message.controller');
const validate = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  createChannelSchema,
  updateChannelSchema,
  sendMessageSchema,
  editMessageSchema,
  reactionSchema,
  dmSchema,
} = require('../validators/chat.validator');

// Channels: flat router mounted at /api/channels
const channelRouter = express.Router();
channelRouter.use(requireAuth);
channelRouter.get('/:id', channelCtrl.getChannel);
channelRouter.patch('/:id', validate(updateChannelSchema), channelCtrl.updateChannel);
channelRouter.delete('/:id', channelCtrl.removeChannel);
channelRouter.post('/:id/join', channelCtrl.joinChannel);

// Messages nested under channel: /api/channels/:channelId/messages
channelRouter.get('/:channelId/messages', messageCtrl.listMessages);
channelRouter.post(
  '/:channelId/messages',
  validate(sendMessageSchema),
  messageCtrl.sendMessage
);

// Messages: flat /api/messages/:id for edit/delete/react
const messageRouter = express.Router();
messageRouter.use(requireAuth);
messageRouter.patch('/:id', validate(editMessageSchema), messageCtrl.editMessage);
messageRouter.delete('/:id', messageCtrl.deleteMessage);
messageRouter.post('/:id/reactions', validate(reactionSchema), messageCtrl.toggleReaction);

// Workspace-scoped channel listing/creation
const workspaceChannelRouter = express.Router({ mergeParams: true });
workspaceChannelRouter.use(requireAuth);
workspaceChannelRouter.get('/', channelCtrl.listByWorkspace);
workspaceChannelRouter.post('/', validate(createChannelSchema), channelCtrl.createChannel);

// DM endpoint: POST /api/dm { workspaceId, userId }
const dmRouter = express.Router();
dmRouter.use(requireAuth);
dmRouter.post('/', validate(dmSchema), channelCtrl.getOrCreateDM);

module.exports = { channelRouter, messageRouter, workspaceChannelRouter, dmRouter };
