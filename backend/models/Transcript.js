import mongoose from 'mongoose';

const transcriptSchema = new mongoose.Schema(
  {
    meetingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
      index: true,
    },
    speakerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Speaker',
      default: null,
    },
    speakerName: {
      type: String,
      trim: true,
      default: 'Unknown',
    },
    speakerRole: {
      type: String,
      enum: ['host', 'participant', 'unknown'],
      default: 'unknown',
    },
    timestampMs: {
      type: Number,
      default: 0,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

transcriptSchema.index({ meetingId: 1, createdAt: 1 });

const Transcript = mongoose.model('Transcript', transcriptSchema);
export default Transcript;
