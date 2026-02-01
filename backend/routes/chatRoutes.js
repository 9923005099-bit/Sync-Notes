import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { getHistory, sendMessage } from '../controllers/chatController.js';

const router = express.Router();

router.post('/send', protect, asyncHandler(sendMessage));
router.get('/history', protect, asyncHandler(getHistory));

export default router;
