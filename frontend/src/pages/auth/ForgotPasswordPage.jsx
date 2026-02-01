import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from './AuthShell.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function ForgotPasswordPage() {
  const { forgotPassword, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resetUrl, setResetUrl] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setResetUrl('');

    if (!email.trim()) {
      setError('Email is required.');
      return;
    }

    try {
      const data = await forgotPassword({ email });
      setSuccess(data.message || 'If an account exists, a reset link was generated.');
      if (data.resetUrl) setResetUrl(data.resetUrl);
    } catch (err) {
      setError(err?.response?.data?.message || 'Request failed.');
    }
  };

  return (
    <AuthShell title="Forgot password" subtitle="We’ll generate a reset link (demo mode).">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        )}
        {resetUrl && (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
            Reset URL (demo):
            <div className="mt-1 break-all font-mono text-xs text-slate-600">{resetUrl}</div>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
          <input
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
          />
        </div>

        <button disabled={loading} className="btn-primary w-full">
          {loading ? 'Generating…' : 'Generate reset link'}
        </button>

        <div className="text-sm text-slate-600">
          Back to{' '}
          <Link className="font-semibold text-indigo-700 hover:text-indigo-800" to="/login">
            Login
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
