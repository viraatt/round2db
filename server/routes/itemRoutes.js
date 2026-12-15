const express = require('express');
const { body, param, query } = require('express-validator');
const itemController = require('../controllers/itemController');
const itemService = require('../services/itemService');
const authenticate = require('../middleware/auth');
const requireMembership = require('../middleware/requireMembership');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

// Validate an optional image URL while allowing an empty string.
function isOptionalHttpUrl(value) {
  if (!value) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

router.use(authenticate, requireMembership);

router.post(
  '/',
  body('title').isString().trim().notEmpty().withMessage('Title is required'),
  body('description').optional().isString().withMessage('Description must be text'),
  body('category').isIn(itemService.ITEM_CATEGORIES).withMessage('Invalid category'),
  body('condition').isIn(itemService.ITEM_CONDITIONS).withMessage('Invalid condition'),
  body('imageUrl').optional().isString().trim().custom(isOptionalHttpUrl).withMessage('Image URL must be http or https'),
  validateRequest,
  itemController.create
);

router.get(
  '/',
  query('search').optional().isString().withMessage('Search must be text'),
  query('category').optional({ values: 'falsy' }).isIn(itemService.ITEM_CATEGORIES).withMessage('Invalid category'),
  query('status').optional({ values: 'falsy' }).isIn(itemService.ITEM_STATUSES).withMessage('Invalid status'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limit must be a positive integer'),
  validateRequest,
  itemController.list
);

router.get(
  '/mine',
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limit must be a positive integer'),
  validateRequest,
  itemController.mine
);

router.get(
  '/:id',
  param('id').isMongoId().withMessage('Invalid item ID'),
  validateRequest,
  itemController.getById
);

router.patch(
  '/:id',
  param('id').isMongoId().withMessage('Invalid item ID'),
  body('title').optional().isString().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().isString().withMessage('Description must be text'),
  body('category').optional().isIn(itemService.ITEM_CATEGORIES).withMessage('Invalid category'),
  body('condition').optional().isIn(itemService.ITEM_CONDITIONS).withMessage('Invalid condition'),
  body('imageUrl').optional().isString().trim().custom(isOptionalHttpUrl).withMessage('Image URL must be http or https'),
  validateRequest,
  itemController.update
);

router.delete(
  '/:id',
  param('id').isMongoId().withMessage('Invalid item ID'),
  validateRequest,
  itemController.remove
);

module.exports = router;
