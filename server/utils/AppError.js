// Create an HTTP error that the central handler can safely expose.
class AppError extends Error {
  // Keep the intended status code alongside the message.
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
