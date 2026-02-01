import mongoose from 'mongoose';

const notesSchema = new mongoose.Schema(
  {
    meetingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
      unique: true,
      index: true,
    },
    meetingTitle: {
      type: String,
      trim: true,
      default: '',
    },
    host: {
      type: String,
      trim: true,
      default: '',
    },
    summary: {
      type: String,
      trim: true,
      default: '',
    },
    overview: {
      type: String,
      trim: true,
      default: '',
    },
    keyPoints: {
      type: [String],
      default: [],
    },
    decisions: {
      type: [String],
      default: [],
    },
    tasks: {
      type: [
        {
          title: { type: String, required: true },
          assignedTo: { type: String, default: 'Unassigned' },
          deadline: { type: String, default: null },
        },
      ],
      default: [],
    },
    speakerNotes: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    lastComputedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notesSchema.index({ createdBy: 1, createdAt: -1 });

const Notes = mongoose.model('Notes', notesSchema);
export default Notes;
