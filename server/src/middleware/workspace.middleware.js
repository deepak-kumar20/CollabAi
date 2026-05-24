const Workspace = require('../models/Workspace.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const ROLE_RANK = { viewer: 0, member: 1, admin: 2, owner: 3 };

const loadWorkspace = asyncHandler(async (req, res, next) => {
  const workspace = await Workspace.findById(req.params.workspaceId);
  if (!workspace) throw ApiError.notFound('Workspace not found');

  const member = workspace.findMember(req.user.id);
  if (!member) throw ApiError.forbidden('You are not a member of this workspace');

  req.workspace = workspace;
  req.workspaceRole = member.role;
  next();
});

const requireRole = (minRole) => (req, res, next) => {
  const rank = ROLE_RANK[req.workspaceRole] ?? -1;
  const needed = ROLE_RANK[minRole] ?? Infinity;
  if (rank < needed) {
    return next(ApiError.forbidden(`Requires ${minRole} role or higher`));
  }
  next();
};

module.exports = { loadWorkspace, requireRole };
