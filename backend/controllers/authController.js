import crypto from 'crypto';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import { generateToken } from '../utils/jwtUtils.js';

const sendValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  return null;
};

export const signup = async (req, res) => {
  const validationResponse = sendValidationErrors(req, res);
  if (validationResponse) return;

  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    });
  }

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
  });

  const token = generateToken(user._id);

  return res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  });
};

export const login = async (req, res) => {
  const validationResponse = sendValidationErrors(req, res);
  if (validationResponse) return;

  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const token = generateToken(user._id);

  return res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
  });
};

export const forgotPassword = async (req, res) => {
  const validationResponse = sendValidationErrors(req, res);
  if (validationResponse) return;

  const { email } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  // Security best practice: always return success, even if user doesn't exist
  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If an account exists for this email, a reset link has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save({ validateBeforeSave: false });

  // Demo-friendly response: return token instead of sending email.
  // In production: send email with reset URL.
  const resetUrl = `${req.protocol}://${req.get('host')}/reset-password?token=${rawToken}`;

  return res.status(200).json({
    success: true,
    message: 'Password reset link generated. (Demo mode returns URL in response)',
    resetUrl,
  });
};
