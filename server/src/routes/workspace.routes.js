const express = require('express');

const controller = require('../controllers/workspace.controller');
const validate = require('../middleware/validate.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const { loadWorkspace, requireRole } = require('../middleware/workspace.middleware');
const {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  inviteMemberSchema,
  updateMemberSchema,
} = require('../validators/workspace.validator');

const router = express.Router();

router.use(requireAuth);

router.get('/', controller.listMine);
router.post('/', validate(createWorkspaceSchema), controller.createWorkspace);

router.get('/:workspaceId', loadWorkspace, controller.getWorkspace);
router.patch(
  '/:workspaceId',
  loadWorkspace,
  requireRole('admin'),
  validate(updateWorkspaceSchema),
  controller.updateWorkspace
);
router.delete('/:workspaceId', loadWorkspace, controller.deleteWorkspace);

router.post(
  '/:workspaceId/members',
  loadWorkspace,
  requireRole('admin'),
  validate(inviteMemberSchema),
  controller.inviteMember
);
router.patch(
  '/:workspaceId/members/:userId',
  loadWorkspace,
  requireRole('admin'),
  validate(updateMemberSchema),
  controller.updateMember
);
router.delete(
  '/:workspaceId/members/:userId',
  loadWorkspace,
  requireRole('admin'),
  controller.removeMember
);

module.exports = router;
