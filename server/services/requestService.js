const mongoose = require('mongoose');
const Item = require('../models/Item');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const pagination = require('../utils/pagination');

const MS_PER_DAY = 86400000;
const MAX_BORROW_DAYS = 30;
const ACTIVE_REQUEST_STATUSES = ['pending', 'approved', 'picked_up'];
const BOOKING_OVERLAP_STATUSES = ['approved', 'picked_up'];

const TRANSITIONS = {
  approve: { from: ['pending'], to: 'approved', actor: 'owner' },
  decline: { from: ['pending'], to: 'declined', actor: 'owner' },
  cancel: { from: ['pending', 'approved'], to: 'cancelled', actor: 'borrower' },
  pickup: { from: ['approved'], to: 'picked_up', actor: 'owner' },
  return: { from: ['picked_up'], to: 'returned', actor: 'owner' }
};

// Parse a YYYY-MM-DD string into a UTC midnight Date or throw 400.
function parseUtcDate(value, fieldName) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim());
  if (!match) {
    throw new AppError(400, `${fieldName} must use YYYY-MM-DD format`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    throw new AppError(400, `${fieldName} is not a valid calendar date`);
  }

  return date;
}

// Return today's UTC midnight Date.
function getTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

// Validate fromDate and toDate against UTC today, ordering, and 30-day max rules.
function validateDateRange(fromStr, toStr) {
  const fromDate = parseUtcDate(fromStr, 'fromDate');
  const toDate = parseUtcDate(toStr, 'toDate');
  const todayUtc = getTodayUtc();

  if (fromDate < todayUtc) {
    throw new AppError(400, 'fromDate must be today (UTC) or later');
  }
  if (toDate < fromDate) {
    throw new AppError(400, 'toDate must be on or after fromDate');
  }

  const inclusiveDays = Math.floor((toDate - fromDate) / MS_PER_DAY) + 1;
  if (inclusiveDays > MAX_BORROW_DAYS) {
    throw new AppError(400, 'Borrow range cannot exceed 30 days');
  }

  return { fromDate, toDate };
}

// Format a request document into a consistent API response object.
function presentRequest(doc) {
  const item = doc.item && typeof doc.item === 'object' && doc.item._id
    ? {
        id: String(doc.item._id),
        title: doc.item.title,
        category: doc.item.category,
        condition: doc.item.condition,
        status: doc.item.status
      }
    : { id: String(doc.item) };

  const borrower = doc.borrower && typeof doc.borrower === 'object' && doc.borrower._id
    ? { id: String(doc.borrower._id), name: doc.borrower.name }
    : { id: String(doc.borrower), name: '' };

  const owner = doc.owner && typeof doc.owner === 'object' && doc.owner._id
    ? { id: String(doc.owner._id), name: doc.owner.name }
    : { id: String(doc.owner), name: '' };

  return {
    id: String(doc._id),
    item,
    community: String(doc.community),
    borrower,
    owner,
    fromDate: doc.fromDate.toISOString().slice(0, 10),
    toDate: doc.toDate.toISOString().slice(0, 10),
    message: doc.message,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
}

// Check whether any approved or picked_up request overlaps the given UTC date range.
async function hasOverlappingBooking(itemId, fromDate, toDate, excludeRequestId) {
  const query = {
    item: itemId,
    status: { $in: BOOKING_OVERLAP_STATUSES }
  };

  if (excludeRequestId) {
    query._id = { $ne: excludeRequestId };
  }

  const bookings = await Request.find(query).select('fromDate toDate status');
  const todayUtc = getTodayUtc();

  return bookings.some(function checkOverlap(booking) {
    const effectiveTo = booking.status === 'picked_up' && booking.toDate < todayUtc
      ? todayUtc
      : booking.toDate;
    return fromDate <= effectiveTo && toDate >= booking.fromDate;
  });
}

// Load a request by ID and verify community membership and actor permission.
async function loadAuthorizedRequest(user, communityId, requestId, actionName) {
  if (!mongoose.Types.ObjectId.isValid(requestId)) {
    throw new AppError(400, 'Invalid request ID');
  }

  const rule = TRANSITIONS[actionName];
  if (!rule) {
    throw new AppError(409, 'Invalid request transition');
  }

  const request = await Request.findById(requestId);
  if (!request) {
    throw new AppError(404, 'Request not found');
  }
  if (String(request.community) !== String(communityId)) {
    throw new AppError(403, 'Request belongs to another community');
  }

  const expectedUserId = rule.actor === 'owner' ? request.owner : request.borrower;
  if (String(expectedUserId) !== String(user._id)) {
    throw new AppError(403, `Only the ${rule.actor} can perform this action`);
  }

  if (!rule.from.includes(request.status)) {
    throw new AppError(409, `Cannot ${actionName} a request with status ${request.status}`);
  }

  return { request, rule };
}

// Populate item, borrower, and owner names on a request document.
async function populateRequest(doc) {
  await doc.populate([
    { path: 'item', select: 'title category condition status' },
    { path: 'borrower', select: 'name' },
    { path: 'owner', select: 'name' }
  ]);
  return presentRequest(doc);
}

// Create a new borrow request after validating ownership, availability, dates, and overlaps.
async function createRequest(user, communityId, input) {
  if (!mongoose.Types.ObjectId.isValid(input.itemId)) {
    throw new AppError(400, 'Invalid item ID');
  }

  const item = await Item.findById(input.itemId);
  if (!item) {
    throw new AppError(404, 'Item not found');
  }
  if (String(item.community) !== String(communityId)) {
    throw new AppError(403, 'Item belongs to another community');
  }
  if (String(item.owner) === String(user._id)) {
    throw new AppError(400, 'You cannot request your own item');
  }

  const { fromDate, toDate } = validateDateRange(input.fromDate, input.toDate);

  const duplicate = await Request.exists({
    item: item._id,
    borrower: user._id,
    status: { $in: ACTIVE_REQUEST_STATUSES }
  });
  if (duplicate) {
    throw new AppError(409, 'You already have an active request for this item');
  }

  const overlap = await hasOverlappingBooking(item._id, fromDate, toDate);
  if (overlap) {
    throw new AppError(409, 'Requested dates overlap with an existing booking');
  }

  const request = new Request({
    item: item._id,
    community: communityId,
    borrower: user._id,
    owner: item.owner,
    fromDate,
    toDate,
    message: (input.message || '').trim(),
    status: 'pending'
  });

  await request.save();
  return populateRequest(request);
}

// List paginated requests matching a role filter inside the active community.
async function listRequests(filter, query) {
  const { page, limit, skip } = pagination(query.page, query.limit);

  const [requests, total] = await Promise.all([
    Request.find(filter)
      .populate('item', 'title category condition status')
      .populate('borrower', 'name')
      .populate('owner', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Request.countDocuments(filter)
  ]);

  return {
    requests: requests.map(presentRequest),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  };
}

// List paginated incoming requests for items owned by the current user.
async function listIncoming(user, communityId, query) {
  return listRequests({ owner: user._id, community: communityId }, query);
}

// List paginated outgoing requests created by the current user.
async function listOutgoing(user, communityId, query) {
  return listRequests({ borrower: user._id, community: communityId }, query);
}

// Approve a pending request and revert to pending with 409 if an overlap appears.
async function approveRequest(user, communityId, requestId) {
  const { rule } = await loadAuthorizedRequest(user, communityId, requestId, 'approve');
  const updated = await Request.findOneAndUpdate(
    { _id: requestId, status: { $in: rule.from } },
    { status: rule.to },
    { new: true }
  );
  if (!updated) {
    throw new AppError(409, 'Request state changed concurrently');
  }

  const conflict = await hasOverlappingBooking(
    updated.item,
    updated.fromDate,
    updated.toDate,
    updated._id
  );
  if (conflict) {
    await Request.findOneAndUpdate(
      { _id: updated._id, status: 'approved' },
      { status: 'pending' }
    );
    throw new AppError(409, 'Requested dates overlap with an approved booking');
  }

  return populateRequest(updated);
}

// Decline a pending request as the item owner.
async function declineRequest(user, communityId, requestId) {
  const { rule } = await loadAuthorizedRequest(user, communityId, requestId, 'decline');
  const updated = await Request.findOneAndUpdate(
    { _id: requestId, status: { $in: rule.from } },
    { status: rule.to },
    { new: true }
  );
  if (!updated) {
    throw new AppError(409, 'Request state changed concurrently');
  }

  return populateRequest(updated);
}

// Cancel a pending or approved request as the borrower.
async function cancelRequest(user, communityId, requestId) {
  const { rule } = await loadAuthorizedRequest(user, communityId, requestId, 'cancel');
  const updated = await Request.findOneAndUpdate(
    { _id: requestId, status: { $in: rule.from } },
    { status: rule.to },
    { new: true }
  );
  if (!updated) {
    throw new AppError(409, 'Request state changed concurrently');
  }

  return populateRequest(updated);
}

// Mark an approved request picked up by locking the item to lent first.
async function pickupRequest(user, communityId, requestId) {
  const { request, rule } = await loadAuthorizedRequest(user, communityId, requestId, 'pickup');

  const lentItem = await Item.findOneAndUpdate(
    { _id: request.item, status: 'available' },
    { status: 'lent' },
    { new: true }
  );
  if (!lentItem) {
    throw new AppError(409, 'Item is still with the previous borrower');
  }

  const updated = await Request.findOneAndUpdate(
    { _id: requestId, status: { $in: rule.from } },
    { status: rule.to },
    { new: true }
  );
  if (!updated) {
    await Item.findOneAndUpdate(
      { _id: request.item, status: 'lent' },
      { status: 'available' }
    );
    throw new AppError(409, 'Request state changed concurrently');
  }

  return populateRequest(updated);
}

// Mark a picked_up request returned and release the item back to available.
async function returnRequest(user, communityId, requestId) {
  const { rule } = await loadAuthorizedRequest(user, communityId, requestId, 'return');

  const updated = await Request.findOneAndUpdate(
    { _id: requestId, status: { $in: rule.from } },
    { status: rule.to },
    { new: true }
  );
  if (!updated) {
    throw new AppError(409, 'Request state changed concurrently');
  }

  const releasedItem = await Item.findOneAndUpdate(
    { _id: updated.item, status: 'lent' },
    { status: 'available' },
    { new: true }
  );
  if (!releasedItem) {
    throw new AppError(409, 'Item was not in lent state');
  }

  return populateRequest(updated);
}

// Return derived incomingPending and overdueLoans counts for the active community.
async function getCounts(user, communityId) {
  const todayUtc = getTodayUtc();
  const [incomingPending, overdueLoans] = await Promise.all([
    Request.countDocuments({
      community: communityId,
      owner: user._id,
      status: 'pending'
    }),
    Request.countDocuments({
      community: communityId,
      status: 'picked_up',
      toDate: { $lt: todayUtc },
      $or: [{ owner: user._id }, { borrower: user._id }]
    })
  ]);

  return { incomingPending, overdueLoans };
}

module.exports = {
  createRequest,
  listIncoming,
  listOutgoing,
  getCounts,
  approveRequest,
  declineRequest,
  cancelRequest,
  pickupRequest,
  returnRequest
};
