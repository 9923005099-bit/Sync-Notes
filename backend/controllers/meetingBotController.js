import Meeting from '../models/Meeting.js';
import Task from '../models/Task.js';
import Speaker from '../models/Speaker.js';
import Transcript from '../models/Transcript.js';
import Notes from '../models/Notes.js';
import { generateStructuredNotes, formatTranscriptLines } from '../utils/noteTakerService.js';
import { renderNotesPdf } from '../utils/pdfService.js';
import fs from 'fs/promises';
import path from 'path';
import { transcribeAudioFile } from '../utils/sttService.js';

// In-memory runtime for simulated "meeting listening" sessions.
// In production: replace with a job queue + websocket gateway + durable state.
const sessions = new Map();

const parseMeetingTitleFromLink = (meetingLink) => {
  try {
    const url = new URL(meetingLink);
    const host = url.hostname.replace('www.', '');
    if (host.includes('zoom')) return 'Zoom Meeting';
    if (host.includes('meet.google')) return 'Google Meet';
    if (host.includes('teams')) return 'Microsoft Teams';
    return `Meeting on ${host}`;
  } catch {
    return 'Meeting';
  }
};

const msFromTick = (tick) => tick * 8000;

const defaultScript = () => [
  { speaker: 'Host (X)', role: 'host', text: 'Today we will discuss sprint planning and priorities for this week.' },
  { speaker: 'John', role: 'participant', text: 'I will complete the UI by Friday and share the PR for review.' },
  { speaker: 'Sarah', role: 'participant', text: 'Backend API will be ready tomorrow. We should align on response formats.' },
  { speaker: 'Host (X)', role: 'host', text: 'Great. Decision: ship the MVP by end of month and keep scope tight.' },
  { speaker: 'John', role: 'participant', text: 'We need to finalize the dashboard layout today to unblock development.' },
  { speaker: 'Sarah', role: 'participant', text: 'I will add auth middleware improvements and update the meeting endpoints.' },
];

const buildTranscriptLine = ({ timestampMs, speakerName, text }) => {
  const totalSeconds = Math.max(0, Math.floor((timestampMs || 0) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const ts = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return `[${ts}] ${speakerName}: ${text}`;
};

const splitIntoSegments = (text) => {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  // Chunk into ~1-2 sentences per segment for nicer diarized-like UI.
  const parts = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const segments = [];
  for (let i = 0; i < parts.length; i += 2) {
    const chunk = [parts[i], parts[i + 1]].filter(Boolean).join(' ');
    segments.push(chunk);
  }
  return segments;
};

export const uploadRecording = async (req, res) => {
  const file = req.file;
  const titleRaw = typeof req.body?.title === 'string' ? req.body.title.trim() : '';

  if (!file) {
    return res.status(400).json({ success: false, message: 'Recording file is required (field name: media).' });
  }

  try {
    const transcript = await transcribeAudioFile({ filePath: file.path, mimetype: file.mimetype });
    if (!transcript || String(transcript).trim().length < 20) {
      return res.status(400).json({ success: false, message: 'Transcription was too short to generate useful notes.' });
    }

    const fallbackTitle = path.parse(file.originalname || 'Meeting').name;
    const title = titleRaw || fallbackTitle || 'Meeting';

    const meeting = await Meeting.create({
      title,
      transcript: '',
      summary: '',
      status: 'inprogress',
      duration: 0,
      participants: ['Speaker 1'],
      createdBy: req.user._id,
    });

    await Speaker.insertMany([
      { meetingId: meeting._id, name: 'Speaker 1', role: 'host', createdBy: req.user._id },
    ]);

    const chunks = splitIntoSegments(transcript);
    const createdSegments = await Transcript.insertMany(
      chunks.slice(0, 400).map((t, idx) => ({
        meetingId: meeting._id,
        speakerId: null,
        speakerName: 'Speaker 1',
        speakerRole: 'host',
        timestampMs: idx * 12000,
        text: t,
        createdBy: req.user._id,
      }))
    );

    const transcriptLines = createdSegments.map((seg) => buildTranscriptLine({
      timestampMs: seg.timestampMs,
      speakerName: seg.speakerName,
      text: seg.text,
    }));
    meeting.transcript = transcriptLines.join('\n');
    await meeting.save();

    const structured = await generateStructuredNotes({
      meetingTitle: meeting.title,
      host: 'Speaker 1',
      segments: createdSegments.map((s) => ({
        speakerName: s.speakerName,
        speakerRole: s.speakerRole,
        timestampMs: s.timestampMs,
        text: s.text,
      })),
    });

    await Notes.create({
      meetingId: meeting._id,
      meetingTitle: structured.meetingTitle || meeting.title,
      host: structured.host || 'Speaker 1',
      createdBy: req.user._id,
      summary: structured.summary || '',
      overview: structured.overview || '',
      keyPoints: structured.keyPoints || [],
      decisions: structured.decisions || [],
      tasks: structured.tasks || [],
      speakerNotes: structured.speakerNotes || {},
      lastComputedAt: new Date(),
    });

    const createdTasks = await Task.insertMany(
      (structured.tasks || []).slice(0, 15).map((t) => ({
        title: String(t.title || 'Untitled task').trim(),
        assignedTo: String(t.assignedTo || 'Unassigned').trim(),
        deadline: t.deadline ? new Date(t.deadline) : null,
        meetingId: meeting._id,
        createdBy: req.user._id,
      }))
    );

    meeting.status = 'completed';
    meeting.summary = structured.summary || '';
    meeting.duration = Math.max(1, Math.ceil((createdSegments.length * 12) / 60));
    await meeting.save();

    return res.status(201).json({
      success: true,
      message: 'Recording processed. Notes generated.',
      meetingId: meeting._id,
      tasksCreated: createdTasks.length,
    });
  } catch (err) {
    const status = err?.status || 500;
    return res.status(status).json({
      success: false,
      message: err?.message || 'Failed to process recording.',
    });
  } finally {
    try {
      await fs.unlink(file.path);
    } catch {
      // ignore
    }
  }
};

export const startMeeting = async (req, res) => {
  const { meetingLink, mode } = req.body;

  const normalizedMode = mode === 'mic' ? 'mic' : 'sim';

  const link = typeof meetingLink === 'string' ? meetingLink.trim() : '';
  if (normalizedMode !== 'mic') {
    if (!link || link.length < 8) {
      return res.status(400).json({ success: false, message: 'Meeting link is required.' });
    }
  }

  const title = link ? parseMeetingTitleFromLink(link) : 'Live Meeting';

  const meeting = await Meeting.create({
    title,
    transcript: '',
    summary: '',
    status: 'inprogress',
    duration: 0,
    participants: ['Host (X)', 'John', 'Sarah'],
    createdBy: req.user._id,
  });

  const speakers = await Speaker.insertMany(
    normalizedMode === 'mic'
      ? [
          { meetingId: meeting._id, name: 'You', role: 'host', createdBy: req.user._id },
          { meetingId: meeting._id, name: 'Others', role: 'participant', createdBy: req.user._id },
        ]
      : [
          { meetingId: meeting._id, name: 'Host (X)', role: 'host', createdBy: req.user._id },
          { meetingId: meeting._id, name: 'John', role: 'participant', createdBy: req.user._id },
          { meetingId: meeting._id, name: 'Sarah', role: 'participant', createdBy: req.user._id },
        ]
  );

  const hostName = speakers.find((s) => s.role === 'host')?.name || 'Host';

  await Notes.create({
    meetingId: meeting._id,
    meetingTitle: title,
    host: hostName,
    createdBy: req.user._id,
    summary: '',
    overview: 'Listening has started. Notes will update as transcript grows.',
    keyPoints: [],
    decisions: [],
    tasks: [],
    speakerNotes: {},
    lastComputedAt: new Date(),
  });

  if (normalizedMode === 'mic') {
    return res.status(201).json({
      success: true,
      message: 'AI Note-Taker started (mic companion mode).',
      meetingId: meeting._id,
    });
  }

  // Start simulated stream
  const script = defaultScript();
  const state = {
    meetingId: String(meeting._id),
    userId: String(req.user._id),
    tick: 0,
    script,
    running: true,
    intervalId: null,
    transcriptText: '',
  };

  state.intervalId = setInterval(async () => {
    try {
      if (!state.running) return;

      const idx = state.tick;
      if (idx >= state.script.length) {
        // auto-stop after script finishes
        state.running = false;
        clearInterval(state.intervalId);
        sessions.delete(state.meetingId);
        return;
      }

      const item = state.script[idx];
      const timestampMs = msFromTick(idx);

      const speaker = speakers.find((s) => s.name === item.speaker);
      const segment = await Transcript.create({
        meetingId: meeting._id,
        speakerId: speaker?._id || null,
        speakerName: item.speaker,
        speakerRole: item.role,
        timestampMs,
        text: item.text,
        createdBy: req.user._id,
      });

      const line = buildTranscriptLine({
        timestampMs: segment.timestampMs,
        speakerName: segment.speakerName,
        text: segment.text,
      });

      state.transcriptText = state.transcriptText
        ? `${state.transcriptText}\n${line}`
        : line;

      await Meeting.updateOne(
        { _id: meeting._id, createdBy: req.user._id },
        {
          $set: {
            status: 'inprogress',
            transcript: state.transcriptText,
          },
        }
      );

      // Lightweight rolling notes update every 2 segments
      if ((idx + 1) % 2 === 0) {
        const segments = await Transcript.find({ meetingId: meeting._id, createdBy: req.user._id })
          .sort({ createdAt: 1 })
          .lean();

        const structured = await generateStructuredNotes({
          meetingTitle: title,
          host: hostName,
          segments,
        });

        await Notes.updateOne(
          { meetingId: meeting._id, createdBy: req.user._id },
          {
            $set: {
              meetingTitle: structured.meetingTitle || title,
              host: structured.host || hostName,
              summary: structured.summary || '',
              overview: structured.overview || '',
              keyPoints: structured.keyPoints || [],
              decisions: structured.decisions || [],
              tasks: structured.tasks || [],
              speakerNotes: structured.speakerNotes || {},
              lastComputedAt: new Date(),
            },
          }
        );
      }

      state.tick += 1;
    } catch (err) {
      console.error('Meeting bot tick failed:', err);
      state.running = false;
      clearInterval(state.intervalId);
      sessions.delete(state.meetingId);
    }
  }, 2500);

  sessions.set(state.meetingId, state);

  return res.status(201).json({
    success: true,
    message: 'AI Note-Taker started (simulated listener).',
    meetingId: meeting._id,
  });
};

export const addSegment = async (req, res) => {
  const { id } = req.params;
  const { text, speakerName, speakerRole } = req.body;

  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ success: false, message: 'text is required.' });
  }

  const meeting = await Meeting.findOne({ _id: id, createdBy: req.user._id });
  if (!meeting) {
    return res.status(404).json({ success: false, message: 'Meeting not found.' });
  }

  const safeSpeakerName = typeof speakerName === 'string' && speakerName.trim()
    ? speakerName.trim().slice(0, 80)
    : 'You';
  const safeRole = speakerRole === 'host' ? 'host' : 'participant';

  const timestampMs = Math.max(0, Date.now() - new Date(meeting.createdAt).getTime());

  const segment = await Transcript.create({
    meetingId: meeting._id,
    speakerId: null,
    speakerName: safeSpeakerName,
    speakerRole: safeRole,
    timestampMs,
    text: text.trim(),
    createdBy: req.user._id,
  });

  const line = buildTranscriptLine({
    timestampMs: segment.timestampMs,
    speakerName: segment.speakerName,
    text: segment.text,
  });

  meeting.transcript = meeting.transcript ? `${meeting.transcript}\n${line}` : line;
  meeting.status = 'inprogress';
  await meeting.save();

  // Throttled notes refresh: at most once every ~6s
  const notes = await Notes.findOne({ meetingId: meeting._id, createdBy: req.user._id });
  const last = notes?.lastComputedAt ? new Date(notes.lastComputedAt).getTime() : 0;
  const now = Date.now();

  if (now - last >= 6000) {
    const segments = await Transcript.find({ meetingId: meeting._id, createdBy: req.user._id })
      .sort({ createdAt: 1 })
      .limit(120)
      .lean();

    const speakers = await Speaker.find({ meetingId: meeting._id, createdBy: req.user._id }).lean();
    const hostName = speakers.find((s) => s.role === 'host')?.name || 'Host';

    const structured = await generateStructuredNotes({
      meetingTitle: meeting.title,
      host: hostName,
      segments,
    });

    await Notes.updateOne(
      { meetingId: meeting._id, createdBy: req.user._id },
      {
        $set: {
          meetingTitle: structured.meetingTitle || meeting.title,
          host: structured.host || hostName,
          summary: structured.summary || '',
          overview: structured.overview || '',
          keyPoints: structured.keyPoints || [],
          decisions: structured.decisions || [],
          tasks: structured.tasks || [],
          speakerNotes: structured.speakerNotes || {},
          lastComputedAt: new Date(),
        },
      }
    );
  }

  return res.status(201).json({ success: true, segment });
};

export const stopMeeting = async (req, res) => {
  const { meetingId } = req.body;

  if (!meetingId) {
    return res.status(400).json({ success: false, message: 'meetingId is required.' });
  }

  const state = sessions.get(String(meetingId));
  if (state?.intervalId) {
    state.running = false;
    clearInterval(state.intervalId);
    sessions.delete(String(meetingId));
  }

  const meeting = await Meeting.findOne({ _id: meetingId, createdBy: req.user._id });
  if (!meeting) {
    return res.status(404).json({ success: false, message: 'Meeting not found.' });
  }

  const speakers = await Speaker.find({ meetingId: meeting._id, createdBy: req.user._id }).lean();
  const hostName = speakers.find((s) => s.role === 'host')?.name || 'Host';

  const segments = await Transcript.find({ meetingId: meeting._id, createdBy: req.user._id })
    .sort({ createdAt: 1 })
    .lean();

  const structured = await generateStructuredNotes({
    meetingTitle: meeting.title,
    host: hostName,
    segments,
  });

  await Notes.updateOne(
    { meetingId: meeting._id, createdBy: req.user._id },
    {
      $set: {
        meetingTitle: structured.meetingTitle || meeting.title,
        host: structured.host || hostName,
        summary: structured.summary || '',
        overview: structured.overview || '',
        keyPoints: structured.keyPoints || [],
        decisions: structured.decisions || [],
        tasks: structured.tasks || [],
        speakerNotes: structured.speakerNotes || {},
        lastComputedAt: new Date(),
      },
    }
  );

  // Create Tasks in DB (linked to meeting)
  const createdTasks = await Task.insertMany(
    (structured.tasks || []).slice(0, 15).map((t) => ({
      title: String(t.title || 'Untitled task').trim(),
      assignedTo: String(t.assignedTo || 'Unassigned').trim(),
      deadline: t.deadline ? new Date(t.deadline) : null,
      meetingId: meeting._id,
      createdBy: req.user._id,
    }))
  );

  meeting.status = 'completed';
  meeting.summary = structured.summary || meeting.summary;
  meeting.duration = Math.ceil((segments.length * 2.5) / 60);
  await meeting.save();

  return res.status(200).json({
    success: true,
    message: 'AI Note-Taker stopped. Notes finalized.',
    meetingId: meeting._id,
    tasksCreated: createdTasks.length,
  });
};

export const getNotes = async (req, res) => {
  const { id } = req.params;

  const meeting = await Meeting.findOne({ _id: id, createdBy: req.user._id }).lean();
  if (!meeting) {
    return res.status(404).json({ success: false, message: 'Meeting not found.' });
  }

  const [speakers, segments, notes] = await Promise.all([
    Speaker.find({ meetingId: meeting._id, createdBy: req.user._id }).lean(),
    Transcript.find({ meetingId: meeting._id, createdBy: req.user._id })
      .sort({ createdAt: 1 })
      .lean(),
    Notes.findOne({ meetingId: meeting._id, createdBy: req.user._id }).lean(),
  ]);

  return res.status(200).json({
    success: true,
    meeting,
    speakers,
    transcript: segments,
    notes,
  });
};

export const getPdf = async (req, res) => {
  const { id } = req.params;

  const meeting = await Meeting.findOne({ _id: id, createdBy: req.user._id }).lean();
  if (!meeting) {
    return res.status(404).json({ success: false, message: 'Meeting not found.' });
  }

  const [segments, notes] = await Promise.all([
    Transcript.find({ meetingId: meeting._id, createdBy: req.user._id })
      .sort({ createdAt: 1 })
      .lean(),
    Notes.findOne({ meetingId: meeting._id, createdBy: req.user._id }).lean(),
  ]);

  const transcriptText = formatTranscriptLines(segments);
  const transcriptLines = transcriptText.split('\n');

  const doc = renderNotesPdf({ meeting, notes, transcriptLines });

  const filename = `syncnotes-${String(meeting._id)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  doc.pipe(res);
  doc.end();
};
