const User = require('../models/User.model');
const Workspace = require('../models/Workspace.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/ApiResponse');
const { uniqueSlug } = require('../utils/slug');

const listMine = asyncHandler(async (req, res) => {
  const workspaces = await Workspace.find({ 'members.user': req.user.id })
    .select('name slug description icon owner members updatedAt')
    .sort({ updatedAt: -1 });

  const result = workspaces.map((ws) => {
    const me = ws.findMember(req.user.id);
    return {
      _id: ws._id,
      name: ws.name,
      slug: ws.slug,
      description: ws.description,
      icon: ws.icon,
      owner: ws.owner,
      memberCount: ws.members.length,
      myRole: me ? me.role : null,
      updatedAt: ws.updatedAt,
    };
  });

  return ok(res, { workspaces: result });
});

const createWorkspace = asyncHandler(async (req, res) => {
  const { name, description, icon } = req.body;
  const slug = await uniqueSlug(Workspace, name);

  const workspace = await Workspace.create({
    name,
    slug,
    description,
    icon,
    owner: req.user.id,
    members: [{ user: req.user.id, role: 'owner' }],
  });

  await User.findByIdAndUpdate(req.user.id, { $addToSet: { workspaceIds: workspace._id } });

  return created(res, { workspace }, 'Workspace created');
});

const getWorkspace = asyncHandler(async (req, res) => {
  const workspace = await req.workspace.populate('members.user', 'name email avatar');
  return ok(res, { workspace, role: req.workspaceRole });
});

const updateWorkspace = asyncHandler(async (req, res) => {
  const { name, description, icon } = req.body;
  if (name !== undefined) req.workspace.name = name;
  if (description !== undefined) req.workspace.description = description;
  if (icon !== undefined) req.workspace.icon = icon;
  await req.workspace.save();
  return ok(res, { workspace: req.workspace }, 'Workspace updated');
});

const deleteWorkspace = asyncHandler(async (req, res) => {
  if (req.workspace.owner.toString() !== req.user.id) {
    throw ApiError.forbidden('Only the owner can delete the workspace');
  }
  await req.workspace.deleteOne();
  await User.updateMany(
    { workspaceIds: req.workspace._id },
    { $pull: { workspaceIds: req.workspace._id } }
  );
  return ok(res, null, 'Workspace deleted');
});

const inviteMember = asyncHandler(async (req, res) => {
  const { email, role } = req.body;
  const user = await User.findOne({ email });
  if (!user) throw ApiError.notFound('No user found with that email');

  if (req.workspace.findMember(user._id)) {
    throw ApiError.conflict('User is already a member');
  }

  req.workspace.members.push({ user: user._id, role });
  await req.workspace.save();
  await User.findByIdAndUpdate(user._id, { $addToSet: { workspaceIds: req.workspace._id } });

  return created(res, { workspace: req.workspace }, 'Member added');
});

const updateMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  const member = req.workspace.findMember(userId);
  if (!member) throw ApiError.notFound('Member not found');
  if (member.role === 'owner') throw ApiError.badRequest('Cannot change the owner role');

  member.role = role;
  await req.workspace.save();
  return ok(res, { workspace: req.workspace }, 'Member updated');
});

const removeMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const member = req.workspace.findMember(userId);
  if (!member) throw ApiError.notFound('Member not found');
  if (member.role === 'owner') throw ApiError.badRequest('Cannot remove the owner');

  req.workspace.members = req.workspace.members.filter(
    (m) => m.user.toString() !== userId
  );
  await req.workspace.save();
  await User.findByIdAndUpdate(userId, { $pull: { workspaceIds: req.workspace._id } });

  return ok(res, { workspace: req.workspace }, 'Member removed');
});

module.exports = {
  listMine,
  createWorkspace,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
  inviteMember,
  updateMember,
  removeMember,
};
