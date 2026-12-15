const communityService = require('../services/communityService');
const asyncHandler = require('../utils/asyncHandler');

// Create a community and return its safe response fields.
const create = asyncHandler(async function createCommunity(req, res) {
  const community = await communityService.createCommunity(req.user, req.body);
  res.status(201).json({ community });
});

// Return paginated public community discovery results.
const discover = asyncHandler(async function discoverCommunities(req, res) {
  const result = await communityService.discoverCommunities(req.query);
  res.status(200).json(result);
});

// Return cities available from public communities.
const cities = asyncHandler(async function listCities(req, res) {
  const result = await communityService.listPublicCities();
  res.status(200).json({ cities: result });
});

// Join a public community or one identified by a private invite code.
const join = asyncHandler(async function joinCommunity(req, res) {
  const community = await communityService.joinCommunity(req.user, req.body);
  res.status(200).json({ community });
});

// Return all communities joined by the authenticated user.
const mine = asyncHandler(async function listMine(req, res) {
  const communities = await communityService.listUserCommunities(req.user);
  res.status(200).json({ communities });
});

// Change the user's active community to one they have joined.
const setActive = asyncHandler(async function setActiveCommunity(req, res) {
  const community = await communityService.setActiveCommunity(req.user, req.body.communityId);
  res.status(200).json({ community });
});

module.exports = { cities, create, discover, join, mine, setActive };
