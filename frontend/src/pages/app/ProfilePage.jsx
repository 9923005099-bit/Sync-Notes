import PageTransition from '../../components/ui/PageTransition.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <PageTransition>
      <div className="space-y-6">
        <div>
          <div className="text-xl font-extrabold tracking-tight text-[rgb(var(--text))]">
            Profile
          </div>
          <div className="mt-1 text-sm text-[rgb(var(--muted))]">Account details.</div>
        </div>

        <div className="card p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="text-xs font-semibold text-[rgb(var(--muted))]">Name</div>
              <div className="mt-1 text-sm font-semibold text-[rgb(var(--text))]">{user?.name}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[rgb(var(--muted))]">Email</div>
              <div className="mt-1 text-sm font-semibold text-[rgb(var(--text))]">{user?.email}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[rgb(var(--muted))]">User ID</div>
              <div className="mt-1 break-all font-mono text-xs text-[rgb(var(--muted))]">{user?.id}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[rgb(var(--muted))]">Created</div>
              <div className="mt-1 text-sm text-[rgb(var(--muted))]">
                {user?.createdAt ? new Date(user.createdAt).toLocaleString() : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
