const User = require('../models/User.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok } = require('../utils/ApiResponse');

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw ApiError.notFound('User not found');
  return ok(res, { user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, avatar } = req.body;
  const update = {};
  if (typeof name === 'string') update.name = name.trim();
  if (typeof avatar === 'string') update.avatar = avatar;

  const user = await User.findByIdAndUpdate(req.user.id, update, {
    new: true,
    runValidators: true,
  });
  if (!user) throw ApiError.notFound('User not found');
  return ok(res, { user }, 'Profile updated');
});

module.exports = { getProfile, updateProfile };
