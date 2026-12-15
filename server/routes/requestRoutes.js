const express = require('express');
const { body, param, query } = require('express-validator');
const requestController = require('../controllers/requestController');
const authenticate = require('../middleware/auth');
const requireMembership = require('../middleware/requireMembership');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.use(authenticate, requireMembership);

router.post(
  '/',
  body('itemId').isMongoId().withMessage('Valid itemId is required'),
  body('fromDate').isString().trim().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('fromDate must use YYYY-MM-DD format'),
  body('toDate').isString().trim().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('toDate must use YYYY-MM-DD format'),
  body('message').optional().isString().withMessage('Message must be text'),
  validateRequest,
  requestController.create
);

router.get(
  '/incoming',
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limit must be a positive integer'),
  validateRequest,
  requestController.incoming
);

router.get(
  '/outgoing',
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limit must be a positive integer'),
  validateRequest,
  requestController.outgoing
);

router.get('/counts', requestController.counts);

router.patch('/:id/approve', param('id').isMongoId().withMessage('Invalid request ID'), validateRequest, requestController.approve);
router.patch('/:id/decline', param('id').isMongoId().withMessage('Invalid request ID'), validateRequest, requestController.decline);
router.patch('/:id/cancel', param('id').isMongoId().withMessage('Invalid request ID'), validateRequest, requestController.cancel);
router.patch('/:id/pickup', param('id').isMongoId().withMessage('Invalid request ID'), validateRequest, requestController.pickup);
router.patch('/:id/return', param('id').isMongoId().withMessage('Invalid request ID'), validateRequest, requestController.returnItem);

module.exports = router;
