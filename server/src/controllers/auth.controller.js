const jwt = require('jsonwebtoken');

const env = require('../config/env');
const User = require('../models/User.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ok, created } = require('../utils/ApiResponse');

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('Email already registered');

  const user = await User.create({ name, email, password });
  const token = signToken(user);

  return created(res, { user, token }, 'Registered successfully');
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const match = await user.comparePassword(password);
  if (!match) throw ApiError.unauthorized('Invalid email or password');

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  return ok(res, { user, token }, 'Logged in successfully');
});

const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('workspaceIds', 'name slug');
  if (!user) throw ApiError.notFound('User not found');
  return ok(res, { user });
});

module.exports = { register, login, me };
