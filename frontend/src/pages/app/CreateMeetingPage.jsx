import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageTransition from '../../components/ui/PageTransition.jsx';
import { meetingService } from '../../services/meetingService';
import { transcriptionService } from '../../services/transcriptionService';

export default function CreateMeetingPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const recognitionRef = useRef(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechError, setSpeechError] = useState('');

  const [audioFile, setAudioFile] = useState(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRecognition));

    return () => {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
    };
  }, []);

  const ensureRecognition = () => {
    if (recognitionRef.current) return recognitionRef.current;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let interim = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result?.[0]?.transcript || '';
        if (result.isFinal) {
          finalText += text;
        } else {
          interim += text;
        }
      }

      setInterimTranscript(interim.trim());

      const cleanedFinal = finalText.trim();
      if (cleanedFinal) {
        setTranscript((prev) => {
          const spacer = prev && !prev.endsWith('\n') ? '\n' : '';
          return `${prev}${spacer}${cleanedFinal}`.trimStart();
        });
      }
    };

    recognition.onerror = (e) => {
      const msg = e?.error ? `Speech recognition error: ${e.error}` : 'Speech recognition error.';
      setSpeechError(msg);
      setRecording(false);
    };

    recognition.onend = () => {
      setRecording(false);
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;
    return recognition;
  };

  const startRecording = () => {
    setSpeechError('');
    const recognition = ensureRecognition();
    if (!recognition) {
      setSpeechError('Live transcription is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    try {
      recognition.start();
      setRecording(true);
    } catch (e) {
      // Calling start twice throws in most browsers
      setSpeechError(e?.message || 'Could not start live transcription.');
    }
  };

  const stopRecording = () => {
    setSpeechError('');
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
  };

  const uploadAudio = async () => {
    setError('');
    if (!audioFile) {
      setError('Please choose an audio file first.');
      return;
    }

    setUploadingAudio(true);
    try {
      const data = await transcriptionService.uploadAudio(audioFile);
      if (data?.transcript) {
        setTranscript((prev) => {
          const spacer = prev && !prev.endsWith('\n') ? '\n' : '';
          return `${prev}${spacer}${data.transcript}`.trimStart();
        });
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Audio transcription failed.');
    } finally {
      setUploadingAudio(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (transcript.trim().length < 20) {
      setError('Transcript should be at least 20 characters for a useful summary.');
      return;
    }

    setLoading(true);
    try {
      const data = await meetingService.create({ title, transcript });
      navigate(`/app/meetings/${data.meeting._id}`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to process meeting.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div>
          <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">
            Create Meeting
          </div>
          <div className="mt-1 text-sm text-[rgb(var(--muted))]">
            Paste a transcript or use live transcription, then generate an AI summary + tasks.
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <div className="card p-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[rgb(var(--muted))]">
                Meeting Title
              </label>
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Weekly standup – Jan 31"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[rgb(var(--muted))]">
                Transcript
              </label>

              <div className="mb-3 rounded-2xl border border-[rgb(var(--border))] bg-white/5 p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[rgb(var(--muted))]">Audio upload (optional)</div>
                    <div className="mt-1 text-xs text-[rgb(var(--muted))]">
                      Upload works now; transcription activates once an STT provider is configured.
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept="audio/*"
                      className="text-sm"
                      onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                    />
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={!audioFile || uploadingAudio}
                      onClick={uploadAudio}
                    >
                      {uploadingAudio ? 'Uploading…' : 'Upload & Transcribe'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mb-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={!speechSupported || recording}
                  onClick={startRecording}
                  title={speechSupported ? 'Start live transcription' : 'Not supported in this browser'}
                >
                  Start Recording
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={!recording}
                  onClick={stopRecording}
                >
                  Stop
                </button>

                <div className="text-xs text-[rgb(var(--muted))]">
                  {recording ? 'Listening… (browser speech-to-text)' : speechSupported ? 'Live transcription ready' : 'Live transcription not supported'}
                </div>
              </div>

              {speechError && (
                <div className="mb-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                  {speechError}
                </div>
              )}

              {interimTranscript && (
                <div className="mb-2 rounded-xl border border-[rgb(var(--border))] bg-white/5 px-4 py-3 text-sm text-[rgb(var(--text))]">
                  <div className="text-xs font-semibold text-[rgb(var(--muted))]">Live (interim)</div>
                  <div className="mt-1">{interimTranscript}</div>
                </div>
              )}

              <textarea
                className="input min-h-[240px] resize-y"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste your meeting transcript here…\n\nExample: John will send the updated proposal by tomorrow. Sarah should review the onboarding doc next week."
              />
            </div>

            <button disabled={loading} className="btn-primary">
              {loading ? 'Generating…' : 'Generate Summary & Tasks'}
            </button>
          </div>
        </form>
      </div>
    </PageTransition>
  );
}
