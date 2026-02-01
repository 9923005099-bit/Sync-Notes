import mongoose from 'mongoose';

/**
 * Meeting Schema for storing meeting transcripts, summaries, and metadata
 */
const meetingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Meeting title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  transcript: {
    type: String,
    trim: true,
    default: '',
  },
  summary: {
    type: String,
    trim: true,
    default: '',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  participants: [{
    type: String,
    trim: true,
  }],
  duration: {
    type: Number, // in minutes
    default: 0,
  },
  status: {
    type: String,
    enum: ['scheduled', 'inprogress', 'completed', 'cancelled'],
    default: 'completed',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Index for faster queries
meetingSchema.index({ createdBy: 1, createdAt: -1 });
meetingSchema.index({ title: 'text', summary: 'text' }); // Text search

const Meeting = mongoose.model('Meeting', meetingSchema);

export default Meeting;
