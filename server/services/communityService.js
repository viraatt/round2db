const mongoose = require('mongoose');
const Community = require('../models/Community');
const Request = require('../models/Request');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const normalizeCityKey = require('../utils/cityKey');
const generateInviteCode = require('../utils/inviteCode');
const pagination = require('../utils/pagination');

const RECENT_POPULAR_STATUSES = ['approved', 'picked_up', 'returned'];

// Compare city labels consistently in the signup datalist.
function compareCityLabels(left, right) {
  return left.localeCompare(right);
}

// Check whether a membership list contains the target community ID.
function hasCommunityId(communityId, targetId) {
  return String(communityId) === String(targetId);
}

// Present a community without exposing its private invite code.
function presentMemberCommunity(community) {
  return presentCommunity(community, false);
}

// Escape user text before using it as a case-insensitive community search.
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Select public community fields and optionally expose a new private invite code.
function presentCommunity(community, includeInviteCode) {
  const result = {
    id: String(community._id),
    name: community.name,
    type: community.type,
    city: community.city,
    cityKey: community.cityKey,
    area: community.area,
    description: community.description,
    visibility: community.visibility
  };

  if (includeInviteCode && community.visibility === 'private') {
    result.inviteCode = community.inviteCode;
  }

  return result;
}

// Create a community and make its creator a member with it as active.
async function createCommunity(user, input) {
  const city = input.city.trim();
  const community = new Community({
    name: input.name.trim(),
    type: input.type,
    city,
    cityKey: normalizeCityKey(city),
    area: input.area.trim(),
    description: (input.description || '').trim(),
    visibility: input.visibility || 'public',
    inviteCode: generateInviteCode(),
    createdBy: user._id
  });

  await community.save();
  try {
    const membership = await User.updateOne(
      { _id: user._id },
      { $addToSet: { communities: community._id }, $set: { activeCommunity: community._id } }
    );
    if (membership.matchedCount !== 1) {
      throw new AppError(401, 'Not logged in');
    }
  } catch (error) {
    await Community.deleteOne({ _id: community._id });
    throw error;
  }

  return presentCommunity(community, true);
}

// Join a public community by ID or a private community by its invite code.
async function joinCommunity(user, input) {
  if (Boolean(input.communityId) === Boolean(input.inviteCode)) {
    throw new AppError(400, 'Provide either communityId or inviteCode');
  }

  let community;
  if (input.communityId) {
    community = await Community.findById(input.communityId);
    if (!community) {
      throw new AppError(404, 'Community not found');
    }
    if (community.visibility !== 'public') {
      throw new AppError(403, 'Private communities require an invite code');
    }
  } else {
    community = await Community.findOne({ inviteCode: input.inviteCode.trim().toUpperCase() });
    if (!community || community.visibility !== 'private') {
      throw new AppError(404, 'Valid private community invite code required');
    }
  }

  // Match a stored membership against the community being joined.
  function isAlreadyJoined(communityId) {
    return hasCommunityId(communityId, community._id);
  }

  if (user.communities.some(isAlreadyJoined)) {
    throw new AppError(409, 'Already a member of this community');
  }

  const update = { $addToSet: { communities: community._id } };
  if (!user.activeCommunity) {
    update.$set = { activeCommunity: community._id };
  }
  const updatedUser = await User.findOneAndUpdate(
    { _id: user._id, communities: { $ne: community._id } },
    update,
    { new: true }
  );
  if (!updatedUser) {
    throw new AppError(409, 'Already a member of this community');
  }

  return presentCommunity(community, false);
}

// Return distinct city display values for public communities.
async function listPublicCities() {
  const cities = await Community.distinct('city', { visibility: 'public' });
  return cities.sort(compareCityLabels);
}

// Build the database aggregation pipeline for public city discovery.
function buildDiscoveryPipeline(query, paging, cutoff) {
  const match = {
    visibility: 'public',
    cityKey: normalizeCityKey(query.city)
  };

  if (query.search && query.search.trim()) {
    match.name = { $regex: escapeRegex(query.search.trim()), $options: 'i' };
  }

  return [
    { $match: match },
    {
      $lookup: {
        from: Request.collection.name,
        let: { communityId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$community', '$$communityId'] },
                  { $gte: ['$createdAt', cutoff] },
                  { $in: ['$status', RECENT_POPULAR_STATUSES] }
                ]
              }
            }
          },
          { $count: 'count' }
        ],
        as: 'recentRequestCounts'
      }
    },
    {
      $addFields: {
        popularity: {
          $ifNull: [{ $arrayElemAt: ['$recentRequestCounts.count', 0] }, 0]
        }
      }
    },
    { $sort: { popularity: -1, name: 1 } },
    {
      $facet: {
        items: [
          { $skip: paging.skip },
          { $limit: paging.limit },
          {
            $project: {
              _id: 1,
              name: 1,
              type: 1,
              city: 1,
              cityKey: 1,
              area: 1,
              description: 1,
              visibility: 1,
              popularity: 1
            }
          }
        ],
        total: [{ $count: 'count' }]
      }
    }
  ];
}

// Discover public communities by city with aggregated recent request popularity.
async function discoverCommunities(query) {
  const paging = pagination(query.page, query.limit);
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const pipeline = buildDiscoveryPipeline(query, paging, cutoff);
  const [result] = await Community.aggregate(pipeline);
  const total = result && result.total.length ? result.total[0].count : 0;

  return {
    items: result ? result.items : [],
    page: paging.page,
    limit: paging.limit,
    total,
    pages: Math.ceil(total / paging.limit)
  };
}

// List the communities the authenticated user has joined.
async function listUserCommunities(user) {
  const communities = await Community.find({ _id: { $in: user.communities } })
    .select('name type city cityKey area description visibility')
    .sort({ name: 1 });
  return communities.map(presentMemberCommunity);
}

// Set the active community only when the user is already a member.
async function setActiveCommunity(user, communityId) {
  if (!mongoose.Types.ObjectId.isValid(communityId)) {
    throw new AppError(400, 'Invalid community ID');
  }

  // Match a stored membership against the requested active community.
  function isActiveCommunityMember(memberId) {
    return hasCommunityId(memberId, communityId);
  }

  const isMember = user.communities.some(isActiveCommunityMember);
  if (!isMember) {
    throw new AppError(403, 'Not a member of this community');
  }

  await User.updateOne({ _id: user._id }, { $set: { activeCommunity: communityId } });
  return presentCommunity(await Community.findById(communityId), false);
}

module.exports = {
  buildDiscoveryPipeline,
  createCommunity,
  discoverCommunities,
  joinCommunity,
  listPublicCities,
  listUserCommunities,
  setActiveCommunity
};
