import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import PageTransition from '../../components/ui/PageTransition.jsx';
import { meetingBotService } from '../../services/meetingBotService';

const StatusPill = ({ status }) => {
  const map = {
    idle: 'bg-white/5 text-[rgb(var(--muted))]',
    listening: 'bg-indigo-500/10 text-indigo-200',
    processing: 'bg-amber-500/10 text-amber-200',
    done: 'bg-emerald-500/10 text-emerald-200',
  };

  return (
    <div className={`inline-flex items-center gap-2 rounded-xl px-3 py-1 text-xs font-semibold ${map[status] || map.idle}`}>
      <span className="inline-block h-2 w-2 rounded-full bg-current opacity-70" />
      {status.toUpperCase()}
    </div>
  );
};

const TranscriptRow = ({ seg }) => {
  const role = seg.speakerRole;
  const badge = role === 'host' ? 'bg-indigo-600 text-white' : 'bg-white/5 text-[rgb(var(--text))]';

  const ts = useMemo(() => {
    const ms = seg.timestampMs || 0;
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [seg.timestampMs]);

  return (
    <div className="flex gap-3 rounded-2xl border border-[rgb(var(--border))] bg-white/5 p-3">
      <div className="w-12 shrink-0 text-xs font-semibold text-[rgb(var(--muted))]">[{ts}]</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className={`rounded-lg px-2 py-1 text-xs font-bold ${badge}`}>{seg.speakerName}</div>
          {role === 'host' && <div className="text-xs font-semibold text-indigo-200">Host</div>}
        </div>
        <div className="mt-1 text-sm text-[rgb(var(--text))]">{seg.text}</div>
      </div>
    </div>
  );
};

export default function AiNoteTakerPage() {
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingId, setMeetingId] = useState(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [recordingFile, setRecordingFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [mode, setMode] = useState('upload');

  const [notes, setNotes] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [meeting, setMeeting] = useState(null);

  const pollRef = useRef(null);

  const pdfDownloadUrl = useMemo(() => {
    if (!meetingId) return null;
    return meetingBotService.pdfUrl(meetingId);
  }, [meetingId]);


  const start = async () => {
    setError('');
    if (mode !== 'upload') {
      setError('Please use Upload mode for recording-based note taking.');
      return;
    }
    if (!recordingFile) {
      setError('Please choose a meeting recording file (video/audio).');
      return;
    }

    setUploading(true);
    setStatus('processing');
    try {
      const data = await meetingBotService.uploadRecording({
        file: recordingFile,
        title: meetingTitle.trim(),
      });
      setMeetingId(data.meetingId);
      setStatus('done');
      await refresh();
    } catch (err) {
      setStatus('idle');
      setError(err?.response?.data?.message || 'Failed to process recording.');
    } finally {
      setUploading(false);
    }
  };

  const stop = async () => {
    if (!meetingId) return;
    setError('');
    setStatus('processing');
    try {
      await meetingBotService.stop(meetingId);
      setStatus('done');
      await refresh();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to stop session.');
      setStatus('listening');
    }
  };

  const refresh = async () => {
    if (!meetingId) return;
    try {
      const data = await meetingBotService.notes(meetingId);
      setNotes(data.notes);
      setTranscript(data.transcript || []);
      setMeeting(data.meeting);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load notes.');
    }
  };

  useEffect(() => {
    if (!meetingId) return;
    refresh();

    // polling keeps the prototype simple and works everywhere
    pollRef.current = setInterval(() => {
      refresh();
    }, 2000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingId]);

  useEffect(() => {
    if (status !== 'listening' && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, [status]);

  const listeningAnim = {
    initial: { opacity: 0.4 },
    animate: { opacity: [0.35, 1, 0.35] },
    transition: { duration: 1.2, repeat: Infinity },
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">AI Note-Taker</div>
            <div className="mt-1 text-sm text-[rgb(var(--muted))]">
              Upload a meeting recording (video/audio) and generate structured notes + tasks.
            </div>
          </div>
          <StatusPill status={status} />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="card p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-sm font-semibold text-[rgb(var(--text))]">Mode</div>
            <button
              type="button"
              className={mode === 'upload' ? 'btn-primary' : 'btn-ghost'}
              disabled={status === 'listening' || status === 'processing'}
              onClick={() => setMode('upload')}
              title="Upload recording and generate notes"
            >
              Upload
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="text-sm font-semibold text-[rgb(var(--text))]">Title (optional)</div>
              <input
                className="input"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="Weekly sync – Jan 31"
                disabled={status === 'processing' || uploading}
              />
            </div>
            <div>
              <div className="text-sm font-semibold text-[rgb(var(--text))]">Recording</div>
              <input
                type="file"
                accept="audio/*,video/*"
                className="mt-2 text-sm"
                disabled={status === 'processing' || uploading}
                onChange={(e) => setRecordingFile(e.target.files?.[0] || null)}
              />
              <div className="mt-1 text-xs text-[rgb(var(--muted))]">
                Note: transcription requires `STT_PROVIDER=openai` + `OPENAI_API_KEY` on the backend.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              className="btn-primary"
              type="button"
              onClick={start}
              disabled={status === 'processing' || uploading}
            >
              {uploading ? 'Uploading…' : 'Upload & Generate Notes'}
            </button>

            <button
              className="btn-ghost"
              type="button"
              onClick={stop}
              disabled={!meetingId || status !== 'listening'}
            >
              Stop
            </button>

            <button
              className="btn-ghost"
              type="button"
              onClick={refresh}
              disabled={!meetingId}
            >
              Refresh
            </button>

            {status === 'done' && pdfDownloadUrl && (
              <a className="btn-primary" href={pdfDownloadUrl}>
                Download PDF
              </a>
            )}
          </div>

          {status === 'processing' && (
            <motion.div {...listeningAnim} className="text-xs font-semibold text-indigo-200">
              Processing recording… generating transcript and notes.
            </motion.div>
          )}

          {meetingId && (
            <div className="text-xs text-[rgb(var(--muted))]">
              Session ID: <span className="font-mono">{meetingId}</span>
            </div>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-[rgb(var(--text))]">Live Transcript</div>
              <div className="text-xs text-[rgb(var(--muted))]">{transcript.length} segments</div>
            </div>
            <div className="mt-4 space-y-3">
              {transcript.length === 0 ? (
                <div className="text-sm text-[rgb(var(--muted))]">Start a session to see transcript.</div>
              ) : (
                transcript.map((seg) => <TranscriptRow key={seg._id} seg={seg} />)
              )}
            </div>
          </div>

          <div className="card p-5">
            <div className="text-sm font-semibold text-[rgb(var(--text))]">Notes Preview</div>
            <div className="mt-4 space-y-4">
              <div>
                <div className="text-xs font-semibold text-[rgb(var(--muted))]">Title</div>
                <div className="mt-1 text-sm font-semibold text-[rgb(var(--text))]">
                  {notes?.meetingTitle || meeting?.title || '—'}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[rgb(var(--muted))]">Host</div>
                <div className="mt-1 text-sm text-[rgb(var(--text))]">{notes?.host || '—'}</div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[rgb(var(--muted))]">Summary</div>
                <div className="mt-1 whitespace-pre-wrap text-sm text-[rgb(var(--text))]">{notes?.summary || '—'}</div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[rgb(var(--muted))]">Key Points</div>
                {(notes?.keyPoints || []).length === 0 ? (
                  <div className="mt-1 text-sm text-[rgb(var(--muted))]">—</div>
                ) : (
                  <ul className="mt-1 space-y-1 text-sm text-[rgb(var(--text))]">
                    {notes.keyPoints.slice(0, 8).map((p, idx) => (
                      <li key={idx}>• {p}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-[rgb(var(--muted))]">Decisions</div>
                {(notes?.decisions || []).length === 0 ? (
                  <div className="mt-1 text-sm text-[rgb(var(--muted))]">—</div>
                ) : (
                  <ul className="mt-1 space-y-1 text-sm text-[rgb(var(--text))]">
                    {notes.decisions.slice(0, 6).map((p, idx) => (
                      <li key={idx}>• {p}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-[rgb(var(--muted))]">Action Items</div>
                {(notes?.tasks || []).length === 0 ? (
                  <div className="mt-1 text-sm text-[rgb(var(--muted))]">—</div>
                ) : (
                  <ul className="mt-1 space-y-1 text-sm text-[rgb(var(--text))]">
                    {notes.tasks.slice(0, 8).map((t, idx) => (
                      <li key={idx}>
                        • {t.title}{' '}
                        <span className="text-[rgb(var(--muted))]">— {t.assignedTo || 'Unassigned'}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
