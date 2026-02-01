import Chat from '../models/Chat.js';
import { generateChatResponse } from '../utils/chatbotService.js';

export const sendMessage = async (req, res) => {
  const { message } = req.body;

  if (!message || !String(message).trim()) {
    return res.status(400).json({ success: false, message: 'Message is required.' });
  }

  const response = await generateChatResponse(String(message).trim(), req.user._id);

  const chat = await Chat.create({
    message: String(message).trim(),
    response,
    userId: req.user._id,
  });

  return res.status(200).json({
    success: true,
    message: 'Message processed.',
    chat,
  });
};

export const getHistory = async (req, res) => {
  const history = await Chat.find({ userId: req.user._id })
    .sort({ createdAt: 1 })
    .limit(200);

  return res.status(200).json({ success: true, history });
};
