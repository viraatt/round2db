const jwt = require('jsonwebtoken');

// Sign a one-day session token for the authenticated user.
function createToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required');
  }

  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, { expiresIn: '1d' });
}

module.exports = { createToken };
