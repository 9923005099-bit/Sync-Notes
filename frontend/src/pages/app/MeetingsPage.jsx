import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../../components/ui/PageTransition.jsx';
import { meetingService } from '../../services/meetingService';

export default function MeetingsPage() {
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await meetingService.list();
        setMeetings(data.meetings || []);
      } catch (err) {
        setError(err?.response?.data?.message || 'Failed to load meetings.');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">
              Meetings
            </div>
            <div className="mt-1 text-sm text-[rgb(var(--muted))]">
              All your meeting records with AI summaries.
            </div>
          </div>
          <Link to="/app/meetings/new" className="btn-primary">
            Create Meeting
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="card overflow-hidden">
          <div className="grid grid-cols-12 border-b border-[rgb(var(--border))] bg-white/5 px-5 py-3 text-xs font-semibold text-[rgb(var(--muted))]">
            <div className="col-span-6">Title</div>
            <div className="col-span-3">Created</div>
            <div className="col-span-3 text-right">Tasks</div>
          </div>
          <div className="divide-y divide-white/5">
            {loading ? (
              <div className="px-5 py-4 text-sm text-[rgb(var(--muted))]">Loading…</div>
            ) : meetings.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-[rgb(var(--muted))]">
                No meetings yet. Create one to generate summaries & tasks.
              </div>
            ) : (
              meetings.map((m) => (
                <Link
                  key={m._id}
                  to={`/app/meetings/${m._id}`}
                  className="grid grid-cols-12 px-5 py-4 text-sm hover:bg-white/5"
                >
                  <div className="col-span-6 font-semibold text-[rgb(var(--text))]">{m.title}</div>
                  <div className="col-span-3 text-[rgb(var(--muted))]">
                    {new Date(m.createdAt).toLocaleDateString()}
                  </div>
                  <div className="col-span-3 text-right text-[rgb(var(--muted))]">
                    {m.taskCount || 0}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
