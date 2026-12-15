const { randomBytes } = require('crypto');

// Generate an opaque invite code without external dependencies.
function generateInviteCode() {
  return randomBytes(8).toString('hex').toUpperCase();
}

module.exports = generateInviteCode;
