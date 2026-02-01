import Meeting from '../models/Meeting.js';
import Task from '../models/Task.js';
import { isOpenRouterConfigured, openRouterChatCompletion } from './openrouterClient.js';

/**
 * AI Chatbot Service - Generates intelligent responses based on user data
 */

/**
 * Generate chatbot response based on user message and context
 * @param {string} message - User message
 * @param {string} userId - User ID for context
 * @returns {Promise<string>} AI response
 */
export const generateChatResponse = async (message, userId) => {
  if (isOpenRouterConfigured()) {
    try {
      const response = await generateOpenRouterResponse(message, userId);
      if (response) return response;
    } catch {
      // fall back to rule-based implementation
    }
  }

  const lowerMessage = message.toLowerCase();
  
  // Analyze intent
  if (containsGreeting(lowerMessage)) {
    return generateGreeting();
  }
  
  if (containsMeetingQuery(lowerMessage)) {
    return await generateMeetingResponse(userId, lowerMessage);
  }
  
  if (containsTaskQuery(lowerMessage)) {
    return await generateTaskResponse(userId, lowerMessage);
  }
  
  if (containsSummaryQuery(lowerMessage)) {
    return await generateSummaryResponse(userId, lowerMessage);
  }
  
  if (containsHelpQuery(lowerMessage)) {
    return generateHelpResponse();
  }
  
  // Default response
  return generateDefaultResponse(lowerMessage);
};

const buildContextSnapshot = async (userId) => {
  const meetings = await Meeting.find({ createdBy: userId })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  const tasks = await Task.find({ createdBy: userId })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  const meetingsBlock = meetings
    .map((m) => {
      const summary = m.summary ? String(m.summary).slice(0, 400) : '';
      return `- ${m.title} (${new Date(m.createdAt).toISOString().slice(0, 10)})\n  Summary: ${summary || 'N/A'}`;
    })
    .join('\n');

  const tasksBlock = tasks
    .map((t) => {
      const due = t.deadline ? new Date(t.deadline).toISOString().slice(0, 10) : 'N/A';
      return `- [${t.status}] ${t.title} (assignedTo: ${t.assignedTo || 'Unassigned'}, due: ${due})`;
    })
    .join('\n');

  return `User snapshot (most recent first):\n\nMeetings:\n${meetingsBlock || '- (none)'}\n\nTasks:\n${tasksBlock || '- (none)'}`;
};

const generateOpenRouterResponse = async (message, userId) => {
  const context = await buildContextSnapshot(userId);
  const completion = await openRouterChatCompletion({
    messages: [
      {
        role: 'system',
        content:
          'You are SyncNotes, an AI meeting secretary and task assistant. ' +
          'Use the provided user snapshot as grounding. ' +
          'Be concise, action-oriented, and do not invent meetings/tasks not in the snapshot. ' +
          'If the snapshot lacks info, ask a clarifying question.',
      },
      { role: 'user', content: `${context}\n\nUser message: ${message}` },
    ],
    maxTokens: 450,
    temperature: 0.4,
  });

  const content = completion?.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content.trim() : '';
};

/**
 * Check if message contains greeting
 */
const containsGreeting = (message) => {
  const greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening'];
  return greetings.some(greeting => message.includes(greeting));
};

/**
 * Check if message is about meetings
 */
const containsMeetingQuery = (message) => {
  const keywords = ['meeting', 'meetings', 'discussion', 'conference', 'call'];
  return keywords.some(keyword => message.includes(keyword));
};

/**
 * Check if message is about tasks
 */
const containsTaskQuery = (message) => {
  const keywords = ['task', 'tasks', 'todo', 'assignment', 'deadline', 'action item'];
  return keywords.some(keyword => message.includes(keyword));
};

/**
 * Check if message is about summaries
 */
const containsSummaryQuery = (message) => {
  const keywords = ['summary', 'summarize', 'overview', 'recap'];
  return keywords.some(keyword => message.includes(keyword));
};

/**
 * Check if message is asking for help
 */
const containsHelpQuery = (message) => {
  const keywords = ['help', 'how to', 'can you', 'what can', 'assist'];
  return keywords.some(keyword => message.includes(keyword));
};

/**
 * Generate greeting response
 */
const generateGreeting = () => {
  const greetings = [
    "Hello! I'm your SyncNotes AI assistant. How can I help you with your meetings and tasks today?",
    "Hi there! Ready to help you manage your meetings and tasks. What would you like to know?",
    "Hey! I'm here to assist you with meeting summaries, tasks, and productivity tips. What do you need?",
  ];
  return greetings[Math.floor(Math.random() * greetings.length)];
};

/**
 * Generate meeting-related response
 */
const generateMeetingResponse = async (userId, message) => {
  try {
    const meetings = await Meeting.find({ createdBy: userId })
      .sort({ createdAt: -1 })
      .limit(5);
    
    if (meetings.length === 0) {
      return "You haven't created any meetings yet. Click on 'Create Meeting' to get started!";
    }
    
    if (message.includes('how many') || message.includes('count')) {
      const total = await Meeting.countDocuments({ createdBy: userId });
      return `You have ${total} total meeting${total !== 1 ? 's' : ''} recorded in SyncNotes.`;
    }
    
    if (message.includes('latest') || message.includes('recent')) {
      const latest = meetings[0];
      return `Your most recent meeting is "${latest.title}" from ${formatDate(latest.createdAt)}. Would you like me to summarize it?`;
    }
    
    // Default meeting response
    return `You have ${meetings.length} recent meetings. The latest one is "${meetings[0].title}". I can help you with summaries, tasks, or searching through your meetings.`;
  } catch (error) {
    return "I had trouble accessing your meeting data. Please try again.";
  }
};

/**
 * Generate task-related response
 */
const generateTaskResponse = async (userId, message) => {
  try {
    const tasks = await Task.find({ createdBy: userId });
    
    if (tasks.length === 0) {
      return "You don't have any tasks yet. Tasks are automatically created when you process meeting transcripts!";
    }
    
    const todoTasks = tasks.filter(t => t.status === 'todo');
    const inProgressTasks = tasks.filter(t => t.status === 'inprogress');
    const doneTasks = tasks.filter(t => t.status === 'done');
    
    if (message.includes('pending') || message.includes('todo')) {
      return `You have ${todoTasks.length} pending task${todoTasks.length !== 1 ? 's' : ''}. ${todoTasks.length > 0 ? `The top priority is: "${todoTasks[0].title}"` : ''}`;
    }
    
    if (message.includes('completed') || message.includes('done')) {
      return `Great job! You've completed ${doneTasks.length} task${doneTasks.length !== 1 ? 's' : ''} so far. Keep up the good work!`;
    }
    
    if (message.includes('progress')) {
      return `You currently have ${inProgressTasks.length} task${inProgressTasks.length !== 1 ? 's' : ''} in progress. Stay focused!`;
    }
    
    // Default task response
    return `Task Overview:\n• To Do: ${todoTasks.length}\n• In Progress: ${inProgressTasks.length}\n• Completed: ${doneTasks.length}\n\nYou're making great progress!`;
  } catch (error) {
    return "I had trouble accessing your task data. Please try again.";
  }
};

/**
 * Generate summary response
 */
const generateSummaryResponse = async (userId, message) => {
  try {
    const recentMeeting = await Meeting.findOne({ createdBy: userId })
      .sort({ createdAt: -1 });
    
    if (!recentMeeting) {
      return "You don't have any meetings to summarize yet. Create your first meeting to get started!";
    }
    
    if (recentMeeting.summary) {
      return `Here's a summary of "${recentMeeting.title}":\n\n${recentMeeting.summary.substring(0, 300)}...\n\nWould you like the full summary?`;
    }
    
    return "Your recent meetings don't have summaries yet. Process a meeting transcript to generate AI summaries!";
  } catch (error) {
    return "I had trouble generating a summary. Please try again.";
  }
};

/**
 * Generate help response
 */
const generateHelpResponse = () => {
  return `I can help you with:

📝 Meetings - Ask about your meetings, get counts, or view recent ones
✅ Tasks - Check pending tasks, completed tasks, or task progress
📊 Summaries - Get quick summaries of your meetings
💡 Tips - Ask for productivity tips and best practices

Try asking:
• "How many meetings do I have?"
• "What are my pending tasks?"
• "Summarize my latest meeting"
• "Show my task progress"

What would you like to know?`;
};

/**
 * Generate default response
 */
const generateDefaultResponse = (message) => {
  const responses = [
    "I understand you're asking about your meetings or tasks. Could you be more specific?",
    "I'm here to help! Try asking about your meetings, tasks, or summaries.",
    "Interesting question! I can help you with meetings, tasks, and productivity. What would you like to know?",
    "I'm your SyncNotes assistant. Ask me about your meetings, tasks, deadlines, or summaries!",
  ];
  return responses[Math.floor(Math.random() * responses.length)];
};

/**
 * Format date for display
 */
const formatDate = (date) => {
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(date).toLocaleDateString('en-US', options);
};
