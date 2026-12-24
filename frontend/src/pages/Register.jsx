import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { register, clearError } from '../store/slices/authSlice';
import { isTokenValid, redirectFrom } from '../utils';
import { ensureBackendReady } from '../api/backendWake';
import AuthShell from '../components/AuthShell';
import Icon from '../components/Icons';
import PasswordInput from '../components/PasswordInput';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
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
    dispatch(
      register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      })
    );
  };

  return (
    <AuthShell
      eyebrow="Create an account"
      title="Join QuickVend"
      subtitle="Save favourites, check out faster and track your orders."
    >
      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <label htmlFor="register-name" className="label">Full name</label>
          <div className="relative">
            <Icon
              name="user"
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="register-name"
              type="text"
              required
              autoComplete="name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Your name"
              className="input pl-10"
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-email" className="label">Email</label>
          <div className="relative">
            <Icon
              name="mail"
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="register-email"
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
          <label htmlFor="register-password" className="label">Password</label>
          <PasswordInput
            id="register-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            autoComplete="new-password"
            minLength={6}
            icon="lock"
          />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Use at least 6 characters.
          </p>
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary h-11 w-full">
          {loading ? (
            <>
              <Icon name="loader" size={17} className="animate-spin" /> Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-400">
        Already have an account?{' '}
        <Link
          to="/login"
          state={location.state}
          className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
