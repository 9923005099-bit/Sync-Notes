import express from 'express';
import { body } from 'express-validator';
import { forgotPassword, login, signup } from '../controllers/authController.js';

const router = express.Router();

const emailValidator = body('email')
  .isEmail()
  .withMessage('Please provide a valid email')
  .normalizeEmail();

router.post(
  '/signup',
  [
    body('name')
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Name must be between 2 and 50 characters'),
    emailValidator,
    body('password')
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be at least 6 characters'),
  ],
  async (req, res, next) => {
    try {
      await signup(req, res);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/login',
  [
    emailValidator,
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res, next) => {
    try {
      await login(req, res);
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/forgot-password',
  [emailValidator],
  async (req, res, next) => {
    try {
      await forgotPassword(req, res);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
