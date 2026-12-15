const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authenticate = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.post(
  '/register',
  body('name').isString().trim().notEmpty().withMessage('Name is required'),
  body('email').isString().trim().isEmail().withMessage('A valid email is required'),
  body('password').isString().notEmpty().withMessage('Password is required'),
  body('city').isString().trim().notEmpty().withMessage('City is required'),
  validateRequest,
  authController.register
);
router.post(
  '/login',
  body('email').isString().trim().isEmail().withMessage('A valid email is required'),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validateRequest,
  authController.login
);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);

module.exports = router;
