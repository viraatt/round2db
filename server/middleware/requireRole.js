const AppError = require('../utils/AppError');

// Build a middleware that requires one of the specified user roles.
function requireRole(...roles) {
  // Check the authenticated user's role for the current route.
  return function checkRole(req, res, next) {
    if (!req.user) {
      return next(new AppError(401, 'Not logged in'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Not allowed'));
    }

    return next();
  };
}

module.exports = requireRole;
