const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Require a valid session cookie and attach its user to the request.
const authenticate = asyncHandler(async function authenticateUser(req, res, next) {
  const token = req.cookies && req.cookies.token;
  if (!token) {
    throw new AppError(401, 'Not logged in');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new AppError(401, 'Not logged in');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, 'Not logged in');
  }

  req.user = user;
  next();
});

module.exports = authenticate;
