import Task from '../models/Task.js';
import Meeting from '../models/Meeting.js';

export const createTask = async (req, res) => {
  const { title, assignedTo, deadline, status, meetingId, priority, description } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ success: false, message: 'Task title is required.' });
  }

  if (meetingId) {
    const meeting = await Meeting.findOne({ _id: meetingId, createdBy: req.user._id });
    if (!meeting) {
      return res.status(400).json({ success: false, message: 'Invalid meetingId.' });
    }
  }

  const task = await Task.create({
    title: title.trim(),
    description: description ? String(description).trim() : '',
    assignedTo: assignedTo ? String(assignedTo).trim() : 'Unassigned',
    deadline: deadline ? new Date(deadline) : null,
    status: status || 'todo',
    priority: priority || 'medium',
    meetingId: meetingId || null,
    createdBy: req.user._id,
  });

  return res.status(201).json({ success: true, task });
};

export const getTasks = async (req, res) => {
  const { status, meetingId } = req.query;

  const filter = { createdBy: req.user._id };
  if (status) filter.status = status;
  if (meetingId) filter.meetingId = meetingId;

  const tasks = await Task.find(filter).sort({ createdAt: -1 });
  return res.status(200).json({ success: true, tasks });
};

export const updateTaskStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['todo', 'inprogress', 'done'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }

  const task = await Task.findOneAndUpdate(
    { _id: id, createdBy: req.user._id },
    { status },
    { new: true }
  );

  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found.' });
  }

  return res.status(200).json({ success: true, task });
};
