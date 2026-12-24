import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { updateUserName } from '../store/slices/authSlice';
import Icon from '../components/Icons';
import PasswordInput from '../components/PasswordInput';
import { apiError, formatDate, getInitials } from '../utils';
import { useToast } from '../utils/toast';

export default function Profile() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { user } = useSelector((s) => s.auth);

  const [profile, setProfile] = useState(user);
  const [profileLoading, setProfileLoading] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    let active = true;
    API.get('/users/me')
      .then((res) => {
        if (!active) return;
        setProfile(res.data);
        setName(res.data.name || '');
      })
      .catch(() => {
        /* keep locally cached profile if refresh fails */
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateName = async (event) => {
    event.preventDefault();
    if (savingName) return;
    const trimmed = name.trim();
    setNameError('');
    if (!trimmed) {
      setNameError('Please enter your name.');
      return;
    }
    setSavingName(true);
    try {
      const res = await API.put('/users/me', { name: trimmed });
      setProfile((prev) => ({ ...prev, ...res.data }));
      setName(res.data.name);
      dispatch(updateUserName(res.data.name));
      toast.success('Name updated');
    } catch (err) {
      const message = apiError(err, 'Failed to update name');
      setNameError(message);
      toast.error(message);
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (savingPassword) return;
    setPasswordError('');
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    setSavingPassword(true);
    try {
      await API.put('/users/me/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Password changed successfully');
    } catch (err) {
      const message = apiError(err, 'Failed to change password');
      setPasswordError(message);
      toast.error(message);
    } finally {
      setSavingPassword(false);
    }
  };

  const displayName = profile?.name || user?.name || '';
  const role = (profile?.role || user?.role || '').replace('ROLE_', '');

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
          Account
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">My profile</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your personal details and password.
        </p>
      </div>

      <section className="card mb-6 flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xl font-bold text-white">
          {getInitials(displayName)}
        </div>
        <div className="min-w-0 flex-1">
          {profileLoading ? (
            <div className="space-y-2">
              <div className="h-5 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-56 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-bold">{displayName}</h2>
                <span className="badge bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {role === 'ADMIN' ? 'Admin' : 'Customer'}
                </span>
              </div>
              <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                {profile?.email || user?.email}
              </p>
              {profile?.createdAt && (
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  Member since {formatDate(profile.createdAt)}
                </p>
              )}
            </>
          )}
        </div>
        <Link to="/orders" className="btn btn-secondary">
          <Icon name="package" size={17} /> My orders
        </Link>
      </section>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Link
          to="/orders"
          className="card group flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-800"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Icon name="package" size={19} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
              Order history
            </span>
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
              Track and manage orders
            </span>
          </span>
        </Link>
        <Link
          to="/wishlist"
          className="card group flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-800"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-950/50 dark:text-rose-300">
            <Icon name="heart" size={19} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
              Wishlist
            </span>
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
              Your saved products
            </span>
          </span>
        </Link>
        <Link
          to="/cart"
          className="card group flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-800"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Icon name="cart" size={19} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
              Shopping cart
            </span>
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
              Review items and checkout
            </span>
          </span>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-bold">Account details</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Update the name shown on orders and invoices.
          </p>
          <form onSubmit={handleUpdateName} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="profile-email" className="label">Email</label>
              <input
                id="profile-email"
                type="email"
                value={profile?.email || user?.email || ''}
                readOnly
                disabled
                className="input cursor-not-allowed bg-slate-50 text-slate-500 dark:bg-slate-800/50 dark:text-slate-400"
              />
            </div>
            <div>
              <label htmlFor="profile-name" className="label">Full name</label>
              <input
                id="profile-name"
                type="text"
                required
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (nameError) setNameError('');
                }}
                disabled={savingName}
                autoComplete="name"
                className="input"
              />
              {nameError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {nameError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={savingName || name.trim() === (profile?.name || '')}
              className="btn btn-primary"
            >
              {savingName ? (
                <>
                  <Icon name="loader" size={16} className="animate-spin" /> Saving…
                </>
              ) : (
                'Save changes'
              )}
            </button>
          </form>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-bold">Change password</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Use at least 6 characters for your new password.
          </p>
          <form onSubmit={handleChangePassword} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="current-password" className="label">Current password</label>
              <PasswordInput
                id="current-password"
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value);
                  if (passwordError) setPasswordError('');
                }}
                autoComplete="current-password"
                icon="lock"
              />
            </div>
            <div>
              <label htmlFor="new-password" className="label">New password</label>
              <PasswordInput
                id="new-password"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  if (passwordError) setPasswordError('');
                }}
                autoComplete="new-password"
                minLength={6}
                icon="lock"
              />
            </div>
            {passwordError && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {passwordError}
              </p>
            )}
            <button
              type="submit"
              disabled={savingPassword || !currentPassword || !newPassword}
              className="btn btn-primary"
            >
              {savingPassword ? (
                <>
                  <Icon name="loader" size={16} className="animate-spin" /> Updating…
                </>
              ) : (
                'Update password'
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
