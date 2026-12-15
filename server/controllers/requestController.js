const requestService = require('../services/requestService');
const asyncHandler = require('../utils/asyncHandler');

// Create a borrow request in the active community.
const create = asyncHandler(async function createRequest(req, res) {
  const request = await requestService.createRequest(req.user, req.communityId, req.body);
  res.status(201).json({ request });
});

// Return paginated incoming requests for items owned by the current user.
const incoming = asyncHandler(async function listIncoming(req, res) {
  const result = await requestService.listIncoming(req.user, req.communityId, req.query);
  res.status(200).json(result);
});

// Return paginated outgoing requests created by the current user.
const outgoing = asyncHandler(async function listOutgoing(req, res) {
  const result = await requestService.listOutgoing(req.user, req.communityId, req.query);
  res.status(200).json(result);
});

// Return derived pending and overdue request counts for the active community.
const counts = asyncHandler(async function getCounts(req, res) {
  const result = await requestService.getCounts(req.user, req.communityId);
  res.status(200).json(result);
});

// Approve a pending borrow request.
const approve = asyncHandler(async function approveRequest(req, res) {
  const request = await requestService.approveRequest(req.user, req.communityId, req.params.id);
  res.status(200).json({ request });
});

// Decline a pending borrow request.
const decline = asyncHandler(async function declineRequest(req, res) {
  const request = await requestService.declineRequest(req.user, req.communityId, req.params.id);
  res.status(200).json({ request });
});

// Cancel a pending or approved borrow request as the borrower.
const cancel = asyncHandler(async function cancelRequest(req, res) {
  const request = await requestService.cancelRequest(req.user, req.communityId, req.params.id);
  res.status(200).json({ request });
});

// Mark an approved request as picked up.
const pickup = asyncHandler(async function pickupRequest(req, res) {
  const request = await requestService.pickupRequest(req.user, req.communityId, req.params.id);
  res.status(200).json({ request });
});

// Mark a picked_up request as returned.
const returnItem = asyncHandler(async function returnRequest(req, res) {
  const request = await requestService.returnRequest(req.user, req.communityId, req.params.id);
  res.status(200).json({ request });
});

module.exports = { create, incoming, outgoing, counts, approve, decline, cancel, pickup, returnItem };
