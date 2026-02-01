import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { createTask, getTasks, updateTaskStatus } from '../controllers/taskController.js';

const router = express.Router();

router.post('/create', protect, asyncHandler(createTask));
router.get('/', protect, asyncHandler(getTasks));
router.patch('/:id/status', protect, asyncHandler(updateTaskStatus));

export default router;
