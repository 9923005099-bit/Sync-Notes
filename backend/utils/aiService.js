/**
 * AI Service for generating meeting summaries and extracting tasks
 * This is a simulated AI - in production, you would integrate with OpenAI, Claude, or similar
 */

import { isOpenRouterConfigured, openRouterChatCompletion } from './openrouterClient.js';
import { coerceTasks, extractFirstJsonObject } from './llmJson.js';

/**
 * Generate meeting summary from transcript
 * @param {string} transcript - Meeting transcript
 * @returns {string} Generated summary
 */
export const generateSummary = (transcript) => {
  // Simulate AI processing
  const words = transcript.split(' ').length;
  const sentences = transcript.split(/[.!?]+/).filter(s => s.trim()).length;
  
  // Extract key points (simple keyword extraction)
  const keywords = extractKeywords(transcript);
  
  // Generate summary
  const summary = `Meeting Summary:
  
This meeting covered ${keywords.slice(0, 5).join(', ')} and related topics. The discussion involved ${sentences} main points with approximately ${words} words of conversation.

Key Highlights:
• Discussion focused on ${keywords[0] || 'various topics'}
• Team aligned on next steps and action items
• Important decisions were made regarding project direction

Total Duration: Approximately ${Math.ceil(words / 150)} minutes (estimated based on transcript length)`;

  return summary;
};

/**
 * Extract tasks from meeting transcript using AI
 * @param {string} transcript - Meeting transcript
 * @returns {Array} Array of task objects
 */
export const extractTasks = (transcript) => {
  const tasks = [];
  
  // Keywords that indicate tasks
  const taskIndicators = [
    'need to', 'will', 'should', 'must', 'todo', 'action item',
    'assign', 'responsible', 'deadline', 'by tomorrow', 'by next week',
    'complete', 'finish', 'deliver', 'send', 'create', 'update'
  ];
  
  // Split transcript into sentences
  const sentences = transcript.split(/[.!?]+/).filter(s => s.trim());
  
  sentences.forEach(sentence => {
    const lowerSentence = sentence.toLowerCase();
    
    // Check if sentence contains task indicators
    const hasTaskIndicator = taskIndicators.some(indicator => 
      lowerSentence.includes(indicator)
    );
    
    if (hasTaskIndicator && sentence.trim().length > 10) {
      const task = {
        title: sentence.trim().substring(0, 100),
        assignedTo: extractAssignee(sentence),
        deadline: extractDeadline(sentence),
      };
      
      tasks.push(task);
    }
  });
  
  // Limit to top 10 tasks to avoid overwhelming users
  return tasks.slice(0, 10);
};

const fallbackProcessMeetingTranscript = (transcript) => {
  const summary = generateSummary(transcript);
  const tasks = extractTasks(transcript);
  return { summary, tasks };
};

const buildMeetingExtractionMessages = (transcript) => {
  const safeTranscript = String(transcript || '').slice(0, 12000);

  return [
    {
      role: 'system',
      content:
        'You are SyncNotes, an AI meeting secretary. You will be given a meeting transcript. ' +
        'Return ONLY valid JSON (no markdown) with keys: "summary" (string) and "tasks" (array). ' +
        'Each task must be {"title": string, "assignedTo": string, "deadline": string|null}. ' +
        'Deadline must be ISO-8601 if present, else null. Use "Unassigned" when unknown.',
    },
    {
      role: 'user',
      content:
        'Extract a concise executive summary and actionable tasks from this transcript:\n\n' +
        safeTranscript,
    },
  ];
};

/**
 * Extract assignee from sentence
 * @param {string} sentence - Sentence to analyze
 * @returns {string} Assignee name or 'Unassigned'
 */
const extractAssignee = (sentence) => {
  // Look for common name patterns
  const namePatterns = [
    /\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+(?:will|should|needs to)/i,
    /assign(?:ed)?\s+to\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/i,
    /([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+(?:is|are)\s+responsible/i,
  ];
  
  for (const pattern of namePatterns) {
    const match = sentence.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  
  return 'Unassigned';
};

/**
 * Extract deadline from sentence
 * @param {string} sentence - Sentence to analyze
 * @returns {string|null} Deadline date or null
 */
const extractDeadline = (sentence) => {
  const lowerSentence = sentence.toLowerCase();
  
  // Check for time indicators
  if (lowerSentence.includes('tomorrow')) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString();
  }
  
  if (lowerSentence.includes('next week')) {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek.toISOString();
  }
  
  if (lowerSentence.includes('this week')) {
    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() + 3);
    return thisWeek.toISOString();
  }
  
  if (lowerSentence.includes('end of month')) {
    const endOfMonth = new Date();
    endOfMonth.setMonth(endOfMonth.getMonth() + 1, 0);
    return endOfMonth.toISOString();
  }
  
  return null;
};

/**
 * Extract keywords from text
 * @param {string} text - Text to analyze
 * @returns {Array} Array of keywords
 */
const extractKeywords = (text) => {
  // Remove common stop words
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'been', 'be',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
    'could', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those'
  ]);
  
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3 && !stopWords.has(word));
  
  // Count word frequency
  const frequency = {};
  words.forEach(word => {
    frequency[word] = (frequency[word] || 0) + 1;
  });
  
  // Sort by frequency and return top keywords
  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
};

/**
 * Process meeting transcript - generate summary and extract tasks
 * @param {string} transcript - Meeting transcript
 * @returns {object} Object containing summary and tasks
 */
export const processMeetingTranscript = async (transcript) => {
  if (!isOpenRouterConfigured()) {
    return fallbackProcessMeetingTranscript(transcript);
  }

  try {
    const completion = await openRouterChatCompletion({
      messages: buildMeetingExtractionMessages(transcript),
      maxTokens: 900,
      temperature: 0.2,
    });

    const content = completion?.choices?.[0]?.message?.content;
    const parsed = extractFirstJsonObject(content);

    const summary = typeof parsed?.summary === 'string' ? parsed.summary.trim() : '';
    const tasks = coerceTasks(parsed?.tasks);

    if (!summary) {
      return fallbackProcessMeetingTranscript(transcript);
    }

    return { summary, tasks };
  } catch {
    return fallbackProcessMeetingTranscript(transcript);
  }
};
