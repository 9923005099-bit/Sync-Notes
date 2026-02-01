import { isOpenRouterConfigured, openRouterChatCompletion } from './openrouterClient.js';
import { coerceTasks, extractFirstJsonObject } from './llmJson.js';

const toClock = (ms) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export const formatTranscriptLines = (segments) => {
  return (segments || [])
    .map((s) => {
      const ts = toClock(s.timestampMs || 0);
      const name = s.speakerName || 'Unknown';
      return `[${ts}] ${name}: ${s.text}`;
    })
    .join('\n');
};

const fallbackNotesFromSegments = ({ meetingTitle, host, segments }) => {
  const speakerNotes = {};
  const decisions = [];
  const tasks = [];
  const keyPoints = [];

  (segments || []).forEach((s) => {
    const name = s.speakerName || 'Unknown';
    const text = String(s.text || '').trim();
    if (!text) return;

    speakerNotes[name] = speakerNotes[name] || [];
    if (speakerNotes[name].length < 12) speakerNotes[name].push(text);

    const lower = text.toLowerCase();
    if (lower.includes('we decided') || lower.includes('decision') || lower.includes('agree to')) {
      decisions.push(text);
    }
    if (
      lower.includes('i will') ||
      lower.includes('we will') ||
      lower.includes('should') ||
      lower.includes('need to')
    ) {
      tasks.push({ title: text.slice(0, 160), assignedTo: name, deadline: null });
    }

    if (keyPoints.length < 10) {
      if (lower.includes('discuss') || lower.includes('plan') || lower.includes('scope') || lower.includes('deadline')) {
        keyPoints.push(text);
      }
    }
  });

  return {
    meetingTitle,
    host,
    overview: `AI note-taker captured ${segments?.length || 0} transcript segments.`,
    summary:
      'This is a generated summary preview. Add OPENROUTER_API_KEY for higher-quality structured notes.',
    keyPoints: keyPoints.slice(0, 10),
    decisions: decisions.slice(0, 10),
    tasks: coerceTasks(tasks),
    speakerNotes,
  };
};

const buildPrompt = ({ meetingTitle, host, transcriptText }) => {
  return [
    {
      role: 'system',
      content:
        'You are SyncNotes AI Note-Taker. Return ONLY valid JSON (no markdown). ' +
        'Schema: { meetingTitle: string, host: string, summary: string, overview: string, keyPoints: string[], decisions: string[], tasks: {title:string,assignedTo:string,deadline:string|null}[], speakerNotes: Record<string,string[]> }. ' +
        'Use only information present in the transcript. Keep it concise and actionable. ' +
        'Tasks must be concrete. Deadlines must be ISO-8601 if present, else null.',
    },
    {
      role: 'user',
      content:
        `Meeting title: ${meetingTitle}\nHost: ${host}\n\nTranscript:\n${transcriptText}`,
    },
  ];
};

export const generateStructuredNotes = async ({ meetingTitle, host, segments }) => {
  if (!isOpenRouterConfigured()) {
    return fallbackNotesFromSegments({ meetingTitle, host, segments });
  }

  const transcriptText = formatTranscriptLines(segments).slice(0, 14000);

  try {
    const completion = await openRouterChatCompletion({
      messages: buildPrompt({ meetingTitle, host, transcriptText }),
      maxTokens: 1000,
      temperature: 0.2,
    });

    const content = completion?.choices?.[0]?.message?.content;
    const parsed = extractFirstJsonObject(content);

    const tasks = coerceTasks(parsed?.tasks);

    return {
      meetingTitle: typeof parsed?.meetingTitle === 'string' ? parsed.meetingTitle : meetingTitle,
      host: typeof parsed?.host === 'string' ? parsed.host : host,
      summary: typeof parsed?.summary === 'string' ? parsed.summary : '',
      overview: typeof parsed?.overview === 'string' ? parsed.overview : '',
      keyPoints: Array.isArray(parsed?.keyPoints) ? parsed.keyPoints.slice(0, 15) : [],
      decisions: Array.isArray(parsed?.decisions) ? parsed.decisions.slice(0, 15) : [],
      tasks,
      speakerNotes: parsed?.speakerNotes && typeof parsed.speakerNotes === 'object' ? parsed.speakerNotes : {},
    };
  } catch {
    return fallbackNotesFromSegments({ meetingTitle, host, segments });
  }
};
