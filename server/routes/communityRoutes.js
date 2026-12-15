const express = require('express');
const { body, query } = require('express-validator');
const communityController = require('../controllers/communityController');
const authenticate = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();
const COMMUNITY_TYPES = ['college', 'neighbourhood', 'society', 'workplace', 'other'];

router.get(
  '/discover',
  query('city').isString().trim().notEmpty().withMessage('City is required'),
  query('search').optional().isString().withMessage('Search must be text'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limit must be a positive integer'),
  validateRequest,
  communityController.discover
);
router.get('/cities', communityController.cities);
router.post(
  '/',
  authenticate,
  body('name').isString().trim().notEmpty().withMessage('Name is required'),
  body('type').isIn(COMMUNITY_TYPES).withMessage('Invalid community type'),
  body('city').isString().trim().notEmpty().withMessage('City is required'),
  body('area').isString().trim().notEmpty().withMessage('Area is required'),
  body('description').optional().isString().withMessage('Description must be text'),
  body('visibility').optional().isIn(['public', 'private']).withMessage('Invalid visibility'),
  validateRequest,
  communityController.create
);
router.post(
  '/join',
  authenticate,
  body('communityId').optional().isMongoId().withMessage('Invalid community ID'),
  body('inviteCode').optional().isString().trim().notEmpty().withMessage('Invalid invite code'),
  validateRequest,
  communityController.join
);
router.get('/mine', authenticate, communityController.mine);
router.patch(
  '/active',
  authenticate,
  body('communityId').isMongoId().withMessage('Invalid community ID'),
  validateRequest,
  communityController.setActive
);

module.exports = router;
