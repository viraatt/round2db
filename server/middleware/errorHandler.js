const AppError = require('../utils/AppError');

// Return application and database errors using the shared JSON shape.
function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';

  if (error.type === 'entity.parse.failed' || error.status === 400) {
    statusCode = 400;
    message = 'Invalid request body';
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with those details already exists';
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid input';
  } else if (!(error instanceof AppError) && statusCode === 500) {
    console.error(error);
    message = 'Internal server error';
  }

  return res.status(statusCode).json({ message });
}

module.exports = errorHandler;
