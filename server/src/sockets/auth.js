const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User.model');

async function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));

  try {
    const payload = jwt.verify(token, env.jwt.secret);
    const user = await User.findById(payload.sub).select('name email avatar');
    if (!user) return next(new Error('User not found'));
    socket.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    };
    return next();
  } catch (err) {
    return next(new Error('Invalid or expired token'));
  }
}

module.exports = socketAuth;
