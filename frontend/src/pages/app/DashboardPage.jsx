import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import PageTransition from '../../components/ui/PageTransition.jsx';
import { meetingService } from '../../services/meetingService';
import { taskService } from '../../services/taskService';

const StatCard = ({ label, value, gradient }) => (
  <motion.div
    whileHover={{ y: -2 }}
    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    className="card p-5"
  >
    <div className="text-xs font-semibold text-[rgb(var(--muted))]">{label}</div>
    <div className="mt-2 flex items-end justify-between">
      <div className="text-3xl font-extrabold tracking-tight text-[rgb(var(--text))]">
        {value}
      </div>
      <div className={`h-10 w-10 rounded-2xl ${gradient}`} />
    </div>
  </motion.div>
);

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState([]);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const [m, t] = await Promise.all([meetingService.list(), taskService.list()]);
        setMeetings(m.meetings || []);
        setTasks(t.tasks || []);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, []);

  const stats = useMemo(() => {
    const totalMeetings = meetings.length;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((x) => x.status === 'done').length;
    return { totalMeetings, totalTasks, completedTasks };
  }, [meetings, tasks]);

  return (
    <PageTransition>
      <div className="space-y-6">
        <div>
          <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">
            Dashboard
          </div>
          <div className="mt-1 text-sm text-[rgb(var(--muted))]">
            Your meeting intelligence at a glance.
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Total Meetings"
            value={loading ? '—' : stats.totalMeetings}
            gradient="bg-gradient-to-br from-indigo-600 to-blue-500"
          />
          <StatCard
            label="Total Tasks"
            value={loading ? '—' : stats.totalTasks}
            gradient="bg-gradient-to-br from-amber-500 to-orange-500"
          />
          <StatCard
            label="Completed Tasks"
            value={loading ? '—' : stats.completedTasks}
            gradient="bg-gradient-to-br from-emerald-500 to-teal-500"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-5">
            <div className="text-sm font-semibold text-[rgb(var(--text))]">Recent Meetings</div>
            <div className="mt-3 space-y-3">
              {loading ? (
                <div className="text-sm text-[rgb(var(--muted))]">Loading…</div>
              ) : meetings.length === 0 ? (
                <div className="text-sm text-[rgb(var(--muted))]">No meetings yet.</div>
              ) : (
                meetings.slice(0, 5).map((m) => (
                  <div key={m._id} className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-[rgb(var(--text))]">{m.title}</div>
                      <div className="text-xs text-[rgb(var(--muted))]">{m.taskCount || 0} tasks</div>
                    </div>
                    <div className="text-xs text-[rgb(var(--muted))]">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card p-5">
            <div className="text-sm font-semibold text-[rgb(var(--text))]">Next Actions</div>
            <div className="mt-3 space-y-3">
              {loading ? (
                <div className="text-sm text-[rgb(var(--muted))]">Loading…</div>
              ) : tasks.length === 0 ? (
                <div className="text-sm text-[rgb(var(--muted))]">No tasks yet.</div>
              ) : (
                tasks
                  .filter((t) => t.status !== 'done')
                  .slice(0, 5)
                  .map((t) => (
                    <div key={t._id} className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-[rgb(var(--text))]">{t.title}</div>
                        <div className="text-xs text-[rgb(var(--muted))]">
                          {t.assignedTo || 'Unassigned'}
                          {t.deadline ? ` • due ${new Date(t.deadline).toLocaleDateString()}` : ''}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white/5 px-2 py-1 text-xs font-semibold text-[rgb(var(--muted))]">
                        {t.status}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
