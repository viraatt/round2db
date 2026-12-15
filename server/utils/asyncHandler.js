// Forward asynchronous route errors to Express error middleware.
function asyncHandler(handler) {
  // Catch rejected promises returned by an asynchronous controller.
  return function handleAsyncRoute(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
