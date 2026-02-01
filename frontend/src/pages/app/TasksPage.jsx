import { useEffect, useMemo, useState } from 'react';
import PageTransition from '../../components/ui/PageTransition.jsx';
import { taskService } from '../../services/taskService';

const columns = [
  { key: 'todo', label: 'To Do' },
  { key: 'inprogress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

const statusLabel = (s) => {
  if (s === 'todo') return 'To Do';
  if (s === 'inprogress') return 'In Progress';
  return 'Done';
};

export default function TasksPage() {
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskService.list();
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const grouped = useMemo(() => {
    const map = { todo: [], inprogress: [], done: [] };
    tasks.forEach((t) => {
      (map[t.status] || map.todo).push(t);
    });
    return map;
  }, [tasks]);

  const move = async (taskId, nextStatus) => {
    const prev = tasks;
    setTasks((xs) => xs.map((t) => (t._id === taskId ? { ...t, status: nextStatus } : t)));
    try {
      await taskService.updateStatus(taskId, nextStatus);
    } catch (err) {
      setTasks(prev);
      setError(err?.response?.data?.message || 'Failed to update task status.');
    }
  };

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">
              Tasks
            </div>
            <div className="mt-1 text-sm text-[rgb(var(--muted))]">
              Kanban board from your meetings.
            </div>
          </div>

          <button onClick={load} className="btn-ghost">Refresh</button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-3">
          {columns.map((col) => (
            <div key={col.key} className="card p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-[rgb(var(--text))]">{col.label}</div>
                <div className="rounded-lg bg-white/5 px-2 py-1 text-xs font-semibold text-[rgb(var(--muted))]">
                  {grouped[col.key].length}
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {loading ? (
                  <div className="text-sm text-[rgb(var(--muted))]">Loading…</div>
                ) : grouped[col.key].length === 0 ? (
                  <div className="text-sm text-[rgb(var(--muted))]">No tasks.</div>
                ) : (
                  grouped[col.key].map((t) => (
                    <div key={t._id} className="rounded-2xl border border-[rgb(var(--border))] bg-white/5 p-3">
                      <div className="text-sm font-semibold text-[rgb(var(--text))]">{t.title}</div>
                      <div className="mt-1 text-xs text-[rgb(var(--muted))]">
                        {t.assignedTo || 'Unassigned'}
                        {t.deadline ? ` • due ${new Date(t.deadline).toLocaleDateString()}` : ''}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {columns
                          .filter((c) => c.key !== t.status)
                          .map((c) => (
                            <button
                              key={c.key}
                              onClick={() => move(t._id, c.key)}
                              className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--panel))] px-3 py-1 text-xs font-semibold text-[rgb(var(--text))] hover:bg-white/5"
                            >
                              Move to {statusLabel(c.key)}
                            </button>
                          ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}
