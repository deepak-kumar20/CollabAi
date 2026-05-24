const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  if (!(error instanceof ApiError)) {
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
      error = ApiError.badRequest('Validation failed', details);
    } else if (err.name === 'CastError') {
      error = ApiError.badRequest(`Invalid ${err.path}: ${err.value}`);
    } else if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || 'field';
      error = ApiError.conflict(`Duplicate ${field}`);
    } else if (err.name === 'JsonWebTokenError') {
      error = ApiError.unauthorized('Invalid token');
    } else if (err.name === 'TokenExpiredError') {
      error = ApiError.unauthorized('Token expired');
    } else {
      const statusCode = err.statusCode || 500;
      error = new ApiError(statusCode, err.message || 'Internal server error');
    }
  }

  const payload = {
    success: false,
    message: error.message,
  };

  if (error.details) payload.details = error.details;
  if (env.nodeEnv !== 'production') payload.stack = err.stack;

  res.status(error.statusCode).json(payload);
}

module.exports = { notFound, errorHandler };
