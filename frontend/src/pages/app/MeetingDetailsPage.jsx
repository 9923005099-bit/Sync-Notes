import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageTransition from '../../components/ui/PageTransition.jsx';
import { meetingService } from '../../services/meetingService';

export default function MeetingDetailsPage() {
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [meeting, setMeeting] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await meetingService.getById(id);
        setMeeting(data.meeting);
        setTasks(data.tasks || []);
      } catch (err) {
        setError(err?.response?.data?.message || 'Failed to load meeting.');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  if (loading) {
    return (
      <PageTransition>
        <div className="text-sm text-[rgb(var(--muted))]">Loading…</div>
      </PageTransition>
    );
  }

  if (error) {
    return (
      <PageTransition>
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
          <Link className="btn-ghost" to="/app/meetings">
            Back to Meetings
          </Link>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">
              {meeting?.title}
            </div>
            <div className="mt-1 text-sm text-[rgb(var(--muted))]">
              Created {new Date(meeting?.createdAt).toLocaleString()}
            </div>
          </div>
          <Link className="btn-ghost" to="/app/meetings">
            Back
          </Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-5">
            <div className="text-sm font-semibold text-[rgb(var(--text))]">AI Summary</div>
            <div className="mt-3 whitespace-pre-wrap text-sm text-[rgb(var(--muted))]">
              {meeting?.summary || 'No summary available.'}
            </div>
          </div>

          <div className="card p-5">
            <div className="text-sm font-semibold text-[rgb(var(--text))]">Tasks</div>
            <div className="mt-3 space-y-3">
              {tasks.length === 0 ? (
                <div className="text-sm text-[rgb(var(--muted))]">No tasks extracted.</div>
              ) : (
                tasks.map((t) => (
                  <div key={t._id} className="rounded-xl border border-[rgb(var(--border))] bg-white/5 p-3">
                    <div className="text-sm font-semibold text-[rgb(var(--text))]">{t.title}</div>
                    <div className="mt-1 text-xs text-[rgb(var(--muted))]">
                      {t.assignedTo || 'Unassigned'}
                      {t.deadline ? ` • due ${new Date(t.deadline).toLocaleDateString()}` : ''}
                    </div>
                    <div className="mt-2 inline-flex rounded-lg bg-white/5 px-2 py-1 text-xs font-semibold text-[rgb(var(--muted))]">
                      {t.status}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="text-sm font-semibold text-[rgb(var(--text))]">Transcript</div>
          <div className="mt-3 whitespace-pre-wrap text-sm text-[rgb(var(--muted))]">
            {meeting?.transcript}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
