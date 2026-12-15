const AppError = require('../utils/AppError');

// Forward unmatched routes to the central error handler.
function notFound(req, res, next) {
  return next(new AppError(404, 'Route not found'));
}

module.exports = notFound;
