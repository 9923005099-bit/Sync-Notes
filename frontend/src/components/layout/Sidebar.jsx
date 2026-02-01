import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';

const nav = [
  { to: '/app', label: 'Dashboard' },
  { to: '/app/ai-notetaker', label: 'AI Note-Taker' },
  { to: '/app/tasks', label: 'Tasks' },
  { to: '/app/chatbot', label: 'AI Chatbot' },
  { to: '/app/profile', label: 'Profile' },
];

export default function Sidebar() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-full w-72 border-r border-[rgb(var(--border))] bg-[rgb(var(--panel))]">
      <div className="px-6 py-6">
        <div className="text-lg font-extrabold tracking-tight text-[rgb(var(--text))]">
          SyncNotes
        </div>
        <div className="mt-1 text-xs font-medium text-[rgb(var(--muted))]">
          AI Meeting Secretary
        </div>
      </div>

      <nav className="px-3">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/app'}
            className={({ isActive }) =>
              [
                'group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition',
                'outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/20',
                isActive
                  ? 'text-indigo-200'
                  : 'text-[rgb(var(--text))] hover:bg-white/5',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute inset-0 rounded-xl bg-indigo-500/10"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <span className="relative">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          onClick={onLogout}
          className="mt-3 w-full rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--panel))] px-3 py-2 text-left text-sm font-semibold text-[rgb(var(--text))] hover:bg-white/5 outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/20"
        >
          Logout
        </button>
      </nav>
    </div>
  );
}
