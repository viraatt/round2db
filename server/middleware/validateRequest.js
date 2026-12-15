const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// Stop a request when express-validator reports invalid input.
function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return next(new AppError(400, result.array()[0].msg));
  }

  return next();
}

module.exports = validateRequest;
