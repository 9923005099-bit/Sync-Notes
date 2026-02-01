import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { protect } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  startMeeting,
  stopMeeting,
  getNotes,
  getPdf,
  addSegment,
  uploadRecording,
} from '../controllers/meetingBotController.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', 'uploads');

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 200 * 1024 * 1024, // 200MB (video upload; audio will be extracted/compressed)
  },
});

router.post('/start', protect, asyncHandler(startMeeting));
router.post('/upload', protect, upload.single('media'), asyncHandler(uploadRecording));
router.post('/:id/segment', protect, asyncHandler(addSegment));
router.post('/stop', protect, asyncHandler(stopMeeting));
router.get('/:id/notes', protect, asyncHandler(getNotes));
router.get('/:id/pdf', protect, asyncHandler(getPdf));

export default router;
