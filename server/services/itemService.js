const mongoose = require('mongoose');
const Item = require('../models/Item');
const Request = require('../models/Request');
const AppError = require('../utils/AppError');
const pagination = require('../utils/pagination');

const ITEM_CATEGORIES = ['books', 'tools', 'electronics', 'sports', 'stationery', 'other'];
const ITEM_CONDITIONS = ['new', 'good', 'fair'];
const ITEM_STATUSES = ['available', 'lent', 'returning'];
const ACTIVE_REQUEST_STATUSES = ['pending', 'approved', 'picked_up', 'returning'];
const BOOKED_STATUSES = ['approved', 'picked_up'];
const MS_PER_DAY = 86400000;

// Return today's UTC midnight Date.
function getTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

// Compute the next available YYYY-MM-DD date from active bookings, or null if free now.
function computeNextFreeFrom(bookings, todayUtc) {
  if (!bookings || bookings.length === 0) {
    return null;
  }

  let latestEnd = null;
  for (const booking of bookings) {
    const effectiveTo = booking.status === 'picked_up' && booking.toDate < todayUtc
      ? todayUtc
      : booking.toDate;
    if (!latestEnd || effectiveTo > latestEnd) {
      latestEnd = effectiveTo;
    }
  }

  if (!latestEnd) {
    return null;
  }

  return new Date(latestEnd.getTime() + MS_PER_DAY).toISOString().slice(0, 10);
}

// Build an activeLoan summary from a picked_up request document.
function formatActiveLoan(reqDoc) {
  if (!reqDoc) {
    return null;
  }

  const todayUtc = getTodayUtc();
  const isOverdue = todayUtc > reqDoc.toDate;
  const daysOverdue = isOverdue ? Math.floor((todayUtc - reqDoc.toDate) / MS_PER_DAY) : 0;

  return {
    requestId: String(reqDoc._id),
    borrowerName: reqDoc.borrower?.name || '',
    borrowerEmail: reqDoc.borrower?.email || '',
    fromDate: reqDoc.fromDate.toISOString().slice(0, 10),
    toDate: reqDoc.toDate.toISOString().slice(0, 10),
    isOverdue,
    daysOverdue
  };
}

// Format an item document into a consistent API response object.
function presentItem(item) {
  const owner = item.owner && typeof item.owner === 'object' && item.owner._id
    ? { id: String(item.owner._id), name: item.owner.name }
    : { id: String(item.owner), name: '' };

  return {
    id: String(item._id),
    title: item.title,
    description: item.description,
    category: item.category,
    condition: item.condition,
    imageUrl: item.imageUrl,
    status: item.status,
    community: String(item.community),
    owner,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt
  };
}

// Load an item by ID and ensure it belongs to the active community.
async function findCommunityItem(communityId, itemId) {
  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    throw new AppError(400, 'Invalid item ID');
  }

  const item = await Item.findById(itemId).populate('owner', 'name');
  if (!item) {
    throw new AppError(404, 'Item not found');
  }

  if (String(item.community) !== String(communityId)) {
    throw new AppError(403, 'Item belongs to another community');
  }

  return item;
}

// Create a new item owned by the current user inside the active community.
async function createItem(user, communityId, input) {
  const item = new Item({
    owner: user._id,
    community: communityId,
    title: input.title.trim(),
    description: (input.description || '').trim(),
    category: input.category,
    condition: input.condition,
    imageUrl: (input.imageUrl || '').trim()
  });

  await item.save();
  await item.populate('owner', 'name');
  return presentItem(item);
}

// List paginated items in the active community with optional text search and filters.
async function listItems(communityId, query) {
  const { page, limit, skip } = pagination(query.page, query.limit);
  const filter = { community: communityId };

  if (query.category) {
    filter.category = query.category;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.search && query.search.trim()) {
    filter.$text = { $search: query.search.trim() };
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('owner', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Item.countDocuments(filter)
  ]);

  const itemIds = items.map(function getId(item) { return item._id; });
  const bookings = itemIds.length > 0
    ? await Request.find({ item: { $in: itemIds }, status: { $in: BOOKED_STATUSES } })
        .select('item toDate status')
    : [];

  const bookingsByItem = new Map();
  for (const booking of bookings) {
    const key = String(booking.item);
    if (!bookingsByItem.has(key)) {
      bookingsByItem.set(key, []);
    }
    bookingsByItem.get(key).push(booking);
  }

  const todayUtc = getTodayUtc();
  return {
    items: items.map(function presentWithAvailability(item) {
      return {
        ...presentItem(item),
        nextFreeFrom: computeNextFreeFrom(bookingsByItem.get(String(item._id)), todayUtc)
      };
    }),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  };
}

// List paginated items owned by the current user in the active community.
async function listMyItems(user, communityId, query) {
  const { page, limit, skip } = pagination(query.page, query.limit);
  const filter = { owner: user._id, community: communityId };

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('owner', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Item.countDocuments(filter)
  ]);

  const itemIds = items.map(function getId(item) { return item._id; });
  const activeLoans = itemIds.length > 0
    ? await Request.find({ item: { $in: itemIds }, status: 'picked_up' })
        .populate('borrower', 'name email')
    : [];

  const loanByItemId = new Map();
  for (const loan of activeLoans) {
    loanByItemId.set(String(loan.item), formatActiveLoan(loan));
  }

  return {
    items: items.map(function attachLoan(item) {
      return {
        ...presentItem(item),
        activeLoan: loanByItemId.get(String(item._id)) || null
      };
    }),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  };
}

// Return a single item with booked date ranges and owner-only active loan info.
async function getItemById(communityId, itemId, user) {
  const item = await findCommunityItem(communityId, itemId);
  const bookings = await Request.find({
    item: item._id,
    status: { $in: BOOKED_STATUSES }
  })
    .populate('borrower', 'name email')
    .sort({ fromDate: 1 });

  const todayUtc = getTodayUtc();
  const bookedRanges = bookings.map(function mapRange(booking) {
    const effectiveTo = booking.status === 'picked_up' && booking.toDate < todayUtc
      ? todayUtc
      : booking.toDate;
    return {
      fromDate: booking.fromDate.toISOString().slice(0, 10),
      toDate: effectiveTo.toISOString().slice(0, 10)
    };
  });

  const result = {
    ...presentItem(item),
    bookedRanges,
    nextFreeFrom: computeNextFreeFrom(bookings, todayUtc)
  };

  const ownerId = item.owner && item.owner._id ? item.owner._id : item.owner;
  if (user && String(ownerId) === String(user._id)) {
    const activeLoanDoc = bookings.find(function findPickedUp(b) {
      return b.status === 'picked_up';
    });
    result.activeLoan = formatActiveLoan(activeLoanDoc);
  }

  return result;
}

// Update editable fields on an item owned by the current user.
async function updateItem(user, communityId, itemId, input) {
  const item = await findCommunityItem(communityId, itemId);
  const ownerId = item.owner && item.owner._id ? item.owner._id : item.owner;
  if (String(ownerId) !== String(user._id)) {
    throw new AppError(403, 'Only the item owner can edit this item');
  }

  const pickedUpExists = await Request.exists({ item: item._id, status: 'picked_up' });
  if (item.status === 'lent' || pickedUpExists) {
    throw new AppError(409, 'Item is currently lent and cannot be edited');
  }

  if (input.title !== undefined) {
    item.title = input.title.trim();
  }
  if (input.description !== undefined) {
    item.description = input.description.trim();
  }
  if (input.category !== undefined) {
    item.category = input.category;
  }
  if (input.condition !== undefined) {
    item.condition = input.condition;
  }
  if (input.imageUrl !== undefined) {
    item.imageUrl = input.imageUrl.trim();
  }

  await item.save();
  await item.populate('owner', 'name');
  return presentItem(item);
}

// Delete an owner's item unless an active borrow request exists for it.
async function deleteItem(user, communityId, itemId) {
  const item = await findCommunityItem(communityId, itemId);
  const ownerId = item.owner && item.owner._id ? item.owner._id : item.owner;
  if (String(ownerId) !== String(user._id)) {
    throw new AppError(403, 'Only the item owner can delete this item');
  }

  const activeRequest = await Request.exists({
    item: item._id,
    status: { $in: ACTIVE_REQUEST_STATUSES }
  });
  if (activeRequest) {
    throw new AppError(409, 'Cannot delete an item with active requests');
  }

  await item.deleteOne();
}

module.exports = {
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  ITEM_STATUSES,
  createItem,
  listItems,
  listMyItems,
  getItemById,
  updateItem,
  deleteItem
};
