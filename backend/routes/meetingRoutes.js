import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { createMeeting, getMeetingById, getMeetings } from '../controllers/meetingController.js';

const router = express.Router();

router.post('/create', protect, asyncHandler(createMeeting));
router.get('/', protect, asyncHandler(getMeetings));
router.get('/:id', protect, asyncHandler(getMeetingById));

export default router;
