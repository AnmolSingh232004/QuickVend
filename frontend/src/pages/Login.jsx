import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { login, clearError } from '../store/slices/authSlice';
import { isTokenValid, redirectFrom } from '../utils';
import { ensureBackendReady } from '../api/backendWake';
import AuthShell from '../components/AuthShell';
import Icon from '../components/Icons';
import PasswordInput from '../components/PasswordInput';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@shop.com', password: 'admin123' },
  { role: 'Customer', email: 'user@shop.com', password: 'user123' },
];

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error, token } = useSelector((s) => s.auth);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  useEffect(() => {
    if (token && isTokenValid(token)) {
      navigate(redirectFrom(location.state), { replace: true });
    }
  }, [token, navigate, location.state]);

  useEffect(() => {
    ensureBackendReady().catch(() => {});
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (loading) return;
    dispatch(login({ email: form.email.trim(), password: form.password }));
  };

  const fillDemo = (account) => {
    dispatch(clearError());
    setForm({ email: account.email, password: account.password });
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to QuickVend"
      subtitle="Access your cart, wishlist and orders."
    >
      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200">
        <Icon name="clock" size={15} className="mt-0.5 shrink-0" />
        <span>
          The backend runs on a free tier and sleeps when idle. This page wakes it automatically —
          after a long idle period the first load can take 1–2 minutes.
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <label htmlFor="login-email" className="label">Email</label>
          <div className="relative">
            <Icon
              name="mail"
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="you@example.com"
              className="input pl-10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="label">Password</label>
          <PasswordInput
            id="login-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            autoComplete="current-password"
            icon="lock"
          />
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary h-11 w-full">
          {loading ? (
            <>
              <Icon name="loader" size={17} className="animate-spin" /> Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-400">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          state={location.state}
          className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Create one
        </Link>
      </p>

      <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-4 dark:border-slate-700">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <Icon name="sparkles" size={14} className="text-indigo-500" /> Demo accounts
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemo(account)}
              disabled={loading}
              className="group rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50/60 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/40"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                  {account.role}
                </span>
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Fill form →
                </span>
              </span>
              <span className="mt-1 block truncate text-xs text-slate-600 dark:text-slate-300">
                {account.email}
              </span>
              <span className="block truncate text-[11px] text-slate-400 dark:text-slate-500">
                {account.password}
              </span>
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
