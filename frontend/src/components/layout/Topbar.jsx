import { useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';

export default function Topbar() {
  const { user } = useAuth();

  const initials = useMemo(() => {
    const name = user?.name || 'User';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }, [user]);

  return (
    <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[rgb(var(--border))] bg-[rgb(var(--panel))]/90 px-6 py-4 backdrop-blur">
      <div>
        <div className="text-sm font-semibold text-[rgb(var(--text))]">Welcome back</div>
        <div className="text-xs text-[rgb(var(--muted))]">Keep your meetings actionable.</div>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-sm font-semibold text-[rgb(var(--text))]">{user?.name}</div>
          <div className="text-xs text-[rgb(var(--muted))]">{user?.email}</div>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-500 text-sm font-extrabold text-white shadow-sm">
          {initials}
        </div>
      </div>
    </div>
  );
}
