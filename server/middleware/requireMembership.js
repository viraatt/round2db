const mongoose = require('mongoose');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Require membership in the community named by x-community-id.
const requireMembership = asyncHandler(async function verifyCommunityMembership(req, res, next) {
  const communityId = req.get('x-community-id');
  if (!communityId || !mongoose.Types.ObjectId.isValid(communityId)) {
    throw new AppError(400, 'A valid x-community-id is required');
  }

  if (!req.user) {
    throw new AppError(401, 'Not logged in');
  }

  const membership = await User.exists({ _id: req.user._id, communities: communityId });
  if (!membership) {
    throw new AppError(403, 'Not a member of this community');
  }

  req.communityId = communityId;
  next();
});

module.exports = requireMembership;
