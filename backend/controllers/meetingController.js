import Meeting from '../models/Meeting.js';
import Task from '../models/Task.js';
import { processMeetingTranscript } from '../utils/aiService.js';

export const createMeeting = async (req, res) => {
  const { title, transcript } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ success: false, message: 'Meeting title is required.' });
  }

  if (!transcript || !transcript.trim()) {
    return res.status(400).json({ success: false, message: 'Meeting transcript is required.' });
  }

  const { summary, tasks } = await processMeetingTranscript(transcript);

  const meeting = await Meeting.create({
    title: title.trim(),
    transcript: transcript.trim(),
    summary,
    createdBy: req.user._id,
  });

  const createdTasks = await Task.insertMany(
    (tasks || []).map((t) => ({
      title: (t.title || 'Untitled task').trim(),
      assignedTo: (t.assignedTo || 'Unassigned').trim(),
      deadline: t.deadline ? new Date(t.deadline) : null,
      meetingId: meeting._id,
      createdBy: req.user._id,
    }))
  );

  return res.status(201).json({
    success: true,
    message: 'Meeting processed successfully.',
    meeting,
    tasks: createdTasks,
  });
};

export const getMeetings = async (req, res) => {
  const meetings = await Meeting.find({ createdBy: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  // Attach task counts (cheap aggregation alternative)
  const meetingIds = meetings.map((m) => m._id);
  const taskCounts = await Task.aggregate([
    { $match: { createdBy: req.user._id, meetingId: { $in: meetingIds } } },
    { $group: { _id: '$meetingId', count: { $sum: 1 } } },
  ]);
  const countByMeetingId = new Map(taskCounts.map((t) => [String(t._id), t.count]));

  const enriched = meetings.map((m) => ({
    ...m,
    taskCount: countByMeetingId.get(String(m._id)) || 0,
  }));

  return res.status(200).json({ success: true, meetings: enriched });
};

export const getMeetingById = async (req, res) => {
  const { id } = req.params;

  const meeting = await Meeting.findOne({ _id: id, createdBy: req.user._id });
  if (!meeting) {
    return res.status(404).json({ success: false, message: 'Meeting not found.' });
  }

  const tasks = await Task.find({ createdBy: req.user._id, meetingId: meeting._id })
    .sort({ createdAt: -1 });

  return res.status(200).json({ success: true, meeting, tasks });
};
