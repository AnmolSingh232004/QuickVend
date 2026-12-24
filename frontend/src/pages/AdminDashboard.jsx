import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import API from '../api/axios';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icons';
import { PageLoader } from '../components/Spinner';
import { apiError, formatPrice } from '../utils';

const STATUS_COLORS = {
  PENDING: '#f59e0b',
  CONFIRMED: '#3b82f6',
  SHIPPED: '#8b5cf6',
  DELIVERED: '#10b981',
  CANCELLED: '#f43f5e',
};

const STAT_CARDS = [
  {
    key: 'totalProducts',
    label: 'Products',
    icon: 'package',
    tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  {
    key: 'totalOrders',
    label: 'Orders',
    icon: 'cart',
    tone: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300',
  },
  {
    key: 'totalUsers',
    label: 'Customers',
    icon: 'users',
    tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300',
  },
  {
    key: 'pendingOrders',
    label: 'Pending orders',
    icon: 'clock',
    tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
  },
  {
    key: 'totalRevenue',
    label: 'Revenue',
    icon: 'banknote',
    tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
    money: true,
  },
];

const QUICK_LINKS = [
  { to: '/admin/products', title: 'Products', text: 'Add, edit and upload images', icon: 'package' },
  { to: '/admin/categories', title: 'Categories', text: 'Organise your catalogue', icon: 'tag' },
  { to: '/admin/orders', title: 'Orders', text: 'View and update statuses', icon: 'truck' },
  { to: '/admin/coupons', title: 'Coupons', text: 'Create discount codes', icon: 'ticket' },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    API.get('/admin/dashboard/stats')
      .then((res) => {
        if (!active) return;
        setStats(res.data);
        setError('');
      })
      .catch((err) => {
        if (active) setError(apiError(err, 'Failed to load dashboard'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const retry = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get('/admin/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      setError(apiError(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  };

  const header = (
    <div className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
        Admin
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Store performance at a glance.
      </p>
    </div>
  );

  if (loading) {
    return (
      <div>
        {header}
        <PageLoader />
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div>
        {header}
        <EmptyState
          icon="alert"
          title="Couldn't load the dashboard"
          message={error}
          action={
            <button type="button" className="btn btn-primary" onClick={retry}>
              <Icon name="refresh" size={17} /> Try again
            </button>
          }
        />
      </div>
    );
  }

  const revenueData = stats?.monthlyRevenue
    ? Object.entries(stats.monthlyRevenue).map(([month, revenue]) => ({ month, revenue }))
    : [];
  const ordersByStatusData = stats?.ordersByStatus
    ? Object.entries(stats.ordersByStatus)
        .map(([name, value]) => ({ name, value }))
        .filter((entry) => entry.value > 0)
    : [];

  return (
    <div>
      {header}

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {STAT_CARDS.map((card) => (
          <div key={card.key} className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.tone}`}>
                <Icon name={card.icon} size={16} />
              </span>
            </div>
            <p className="mt-2 truncate text-xl font-bold tracking-tight sm:text-2xl">
              {card.money
                ? formatPrice(stats?.[card.key] ?? 0)
                : Number(stats?.[card.key] ?? 0).toLocaleString('en-IN')}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="font-bold">Monthly revenue</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Last {revenueData.length || 6} months
          </p>
          <div className="mt-4">
            {revenueData.length === 0 ? (
              <p className="flex h-[260px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No revenue data yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={revenueData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} vertical={false} />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `₹${value >= 1000 ? `${Math.round(value / 100) / 10}k` : value}`}
                  />
                  <Tooltip
                    formatter={(value) => [formatPrice(value), 'Revenue']}
                    contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 13 }}
                    cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                  />
                  <Bar dataKey="revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-bold">Orders by status</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current distribution across all orders
          </p>
          <div className="mt-4">
            {ordersByStatusData.length === 0 ? (
              <p className="flex h-[260px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No orders yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={ordersByStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {ordersByStatusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#6366f1'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 13 }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(value) => (
                      <span className="text-xs text-slate-600 dark:text-slate-300">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="card group flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-800"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-950/60 dark:text-indigo-300">
              <Icon name={link.icon} size={19} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{link.title}</span>
              <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                {link.text}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
