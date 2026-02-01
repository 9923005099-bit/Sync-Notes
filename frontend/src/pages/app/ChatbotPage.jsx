import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import PageTransition from '../../components/ui/PageTransition.jsx';
import { chatService } from '../../services/chatService';

const Bubble = ({ role, text }) => {
  const isUser = role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={
          isUser
            ? 'max-w-[80%] rounded-2xl bg-indigo-600 px-4 py-3 text-sm text-white'
            : 'max-w-[80%] rounded-2xl border border-[rgb(var(--border))] bg-white/5 px-4 py-3 text-sm text-[rgb(var(--text))]'
        }
      >
        {text}
      </div>
    </div>
  );
};

export default function ChatbotPage() {
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);

  useEffect(() => {
    const run = async () => {
      try {
        const data = await chatService.history();
        const mapped = (data.history || []).flatMap((c) => [
          { id: `${c._id}-u`, role: 'user', text: c.message },
          { id: `${c._id}-a`, role: 'ai', text: c.response },
        ]);
        setHistory(mapped);
      } catch (err) {
        setError(err?.response?.data?.message || 'Failed to load chat history.');
      }
    };
    run();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, sending]);

  const send = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = message.trim();
    if (!trimmed) return;

    setMessage('');
    setSending(true);

    const optimisticId = `local-${Date.now()}`;
    setHistory((h) => [...h, { id: `${optimisticId}-u`, role: 'user', text: trimmed }]);

    try {
      const data = await chatService.send(trimmed);
      setHistory((h) => [...h, { id: `${optimisticId}-a`, role: 'ai', text: data.chat.response }]);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div>
          <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">
            AI Chatbot
          </div>
          <div className="mt-1 text-sm text-[rgb(var(--muted))]">
            Ask about meetings, tasks, deadlines, and productivity.
          </div>
        </div>

        <div className="card flex h-[65vh] flex-col overflow-hidden">
          <div className="flex-1 space-y-3 overflow-auto bg-[rgb(var(--bg))] p-4">
            {history.length === 0 ? (
              <div className="rounded-2xl border border-[rgb(var(--border))] bg-white/5 p-4 text-sm text-[rgb(var(--muted))]">
                Try: “Summarize my latest meeting” or “What are my pending tasks?”
              </div>
            ) : (
              history.map((m) => <Bubble key={m.id} role={m.role} text={m.text} />)
            )}

            {sending && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="rounded-2xl border border-[rgb(var(--border))] bg-white/5 px-4 py-3 text-sm text-[rgb(var(--muted))]">
                  Typing…
                </div>
              </motion.div>
            )}

            <div ref={bottomRef} />
          </div>

          <form onSubmit={send} className="border-t border-[rgb(var(--border))] bg-[rgb(var(--panel))] p-4">
            {error && (
              <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-200">
                {error}
              </div>
            )}
            <div className="flex gap-3">
              <input
                className="input"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask SyncNotes…"
              />
              <button disabled={sending} className="btn-primary">
                Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </PageTransition>
  );
}
