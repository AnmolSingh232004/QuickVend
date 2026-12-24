import { useEffect, useState } from 'react';
import API from '../api/axios';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import { TableSkeleton } from '../components/Spinner';
import { apiError, formatDate } from '../utils';
import { useToast } from '../utils/toast';

const defaultForm = { code: '', discountPercent: 10, maxUses: 100, expiresAt: '' };

function couponStatus(coupon) {
  if (!coupon.isActive) {
    return {
      label: 'Inactive',
      tone: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    return {
      label: 'Expired',
      tone: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
    };
  }
  if (coupon.usedCount >= coupon.maxUses) {
    return {
      label: 'Used up',
      tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    };
  }
  return {
    label: 'Active',
    tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  };
}

export default function AdminCoupons() {
  const toast = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(defaultForm);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    API.get('/coupons')
      .then((res) => {
        if (!active) return;
        setCoupons(res.data);
        setLoadError('');
      })
      .catch((err) => {
        if (active) setLoadError(apiError(err, 'Failed to load coupons'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const load = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await API.get('/coupons');
      setCoupons(res.data);
    } catch (err) {
      setLoadError(apiError(err, 'Failed to load coupons'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (creating) return;
    const code = form.code.trim().toUpperCase();
    const discountPercent = Number(form.discountPercent);
    const maxUses = Number(form.maxUses);
    if (!code) {
      toast.error('Coupon code is required');
      return;
    }
    if (!Number.isInteger(discountPercent) || discountPercent < 1 || discountPercent > 100) {
      toast.error('Discount must be a whole number between 1 and 100');
      return;
    }
    if (!Number.isInteger(maxUses) || maxUses < 1) {
      toast.error('Max uses must be at least 1');
      return;
    }
    const body = { code, discountPercent, maxUses };
    if (form.expiresAt) body.expiresAt = `${form.expiresAt}T23:59:59`;
    setCreating(true);
    try {
      await API.post('/coupons', body);
      toast.success(`Coupon ${code} created`);
      setForm(defaultForm);
      await load();
    } catch (err) {
      toast.error(apiError(err, 'Failed to create coupon'));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await API.delete(`/coupons/${deleteTarget.id}`);
      toast.success(`Coupon ${deleteTarget.code} deleted`);
      setCoupons((prev) => prev.filter((coupon) => coupon.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(apiError(err, 'Failed to delete coupon'));
    } finally {
      setDeleting(false);
    }
  };

  const header = (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
        Admin
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Coupons</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Create percentage discount codes for your customers.
      </p>
    </div>
  );

  return (
    <div>
      {header}

      <form onSubmit={handleCreate} noValidate className="card mb-6 p-5 sm:p-6">
        <h2 className="text-lg font-bold">Create coupon</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="coupon-code" className="label">Code</label>
            <input
              id="coupon-code"
              type="text"
              required
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
              disabled={creating}
              placeholder="WELCOME10"
              autoComplete="off"
              className="input font-mono uppercase"
            />
          </div>
          <div>
            <label htmlFor="coupon-discount" className="label">Discount %</label>
            <input
              id="coupon-discount"
              type="number"
              min="1"
              max="100"
              step="1"
              required
              value={form.discountPercent}
              onChange={(event) => setForm({ ...form, discountPercent: event.target.value })}
              disabled={creating}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="coupon-uses" className="label">Max uses</label>
            <input
              id="coupon-uses"
              type="number"
              min="1"
              step="1"
              required
              value={form.maxUses}
              onChange={(event) => setForm({ ...form, maxUses: event.target.value })}
              disabled={creating}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="coupon-expires" className="label">
              Expires <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="coupon-expires"
              type="date"
              value={form.expiresAt}
              onChange={(event) => setForm({ ...form, expiresAt: event.target.value })}
              disabled={creating}
              className="input"
            />
          </div>
        </div>
        <button type="submit" disabled={creating} className="btn btn-primary mt-4">
          {creating ? (
            <>
              <Icon name="loader" size={16} className="animate-spin" /> Creating…
            </>
          ) : (
            <>
              <Icon name="plus" size={17} /> Create coupon
            </>
          )}
        </button>
      </form>

      {loading ? (
        <TableSkeleton rows={4} cols={5} />
      ) : loadError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load coupons"
          message={loadError}
          action={
            <button type="button" className="btn btn-primary" onClick={load}>
              <Icon name="refresh" size={17} /> Try again
            </button>
          }
        />
      ) : coupons.length === 0 ? (
        <EmptyState
          icon="ticket"
          title="No coupons yet"
          message="Create your first discount code using the form above."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Discount</th>
                <th className="px-4 py-3 font-semibold">Usage</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Expires</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {coupons.map((coupon) => {
                const status = couponStatus(coupon);
                return (
                  <tr key={coupon.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-mono font-semibold">{coupon.code}</td>
                    <td className="px-4 py-3 font-medium">{coupon.discountPercent}%</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {coupon.usedCount}/{coupon.maxUses}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${status.tone}`}>{status.label}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">
                      {coupon.expiresAt ? formatDate(coupon.expiresAt) : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(coupon)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                        aria-label={`Delete coupon ${coupon.code}`}
                        title="Delete coupon"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this coupon?"
        message={
          deleteTarget
            ? `Coupon ${deleteTarget.code} will stop working immediately. This can't be undone.`
            : ''
        }
        confirmLabel="Delete coupon"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
