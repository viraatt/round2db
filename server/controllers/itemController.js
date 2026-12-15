const itemService = require('../services/itemService');
const asyncHandler = require('../utils/asyncHandler');

// Create a new item in the active community.
const create = asyncHandler(async function createItem(req, res) {
  const item = await itemService.createItem(req.user, req.communityId, req.body);
  res.status(201).json({ item });
});

// Return paginated items for the active community.
const list = asyncHandler(async function listItems(req, res) {
  const result = await itemService.listItems(req.communityId, req.query);
  res.status(200).json(result);
});

// Return paginated items owned by the current user in the active community.
const mine = asyncHandler(async function listMyItems(req, res) {
  const result = await itemService.listMyItems(req.user, req.communityId, req.query);
  res.status(200).json(result);
});

// Return a single item belonging to the active community.
const getById = asyncHandler(async function getItemById(req, res) {
  const item = await itemService.getItemById(req.communityId, req.params.id, req.user);
  res.status(200).json({ item });
});

// Update an item owned by the current user.
const update = asyncHandler(async function updateItem(req, res) {
  const item = await itemService.updateItem(req.user, req.communityId, req.params.id, req.body);
  res.status(200).json({ item });
});

// Delete an item owned by the current user when no active requests exist.
const remove = asyncHandler(async function deleteItem(req, res) {
  await itemService.deleteItem(req.user, req.communityId, req.params.id);
  res.status(200).json({ message: 'Item deleted' });
});

module.exports = { create, list, mine, getById, update, remove };
