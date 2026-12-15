const AppError = require('./AppError');

// Parse bounded pagination parameters and return MongoDB skip/limit values.
function pagination(pageValue, limitValue) {
  const page = pageValue === undefined || pageValue === '' ? 1 : Number(pageValue);
  const requestedLimit = limitValue === undefined || limitValue === '' ? 20 : Number(limitValue);

  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(requestedLimit) || requestedLimit < 1) {
    throw new AppError(400, 'page and limit must be positive integers');
  }

  const limit = Math.min(requestedLimit, 50);
  return { page, limit, skip: (page - 1) * limit };
}

module.exports = pagination;
