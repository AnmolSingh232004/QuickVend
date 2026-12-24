import { Link, NavLink, Outlet } from 'react-router-dom';
import Icon from './Icons';

const TABS = [
  { to: '/admin', label: 'Dashboard', icon: 'layout', end: true },
  { to: '/admin/products', label: 'Products', icon: 'package' },
  { to: '/admin/categories', label: 'Categories', icon: 'tag' },
  { to: '/admin/orders', label: 'Orders', icon: 'truck' },
  { to: '/admin/coupons', label: 'Coupons', icon: 'ticket' },
];

export default function AdminLayout() {
  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Admin sections">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) => `inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon name={tab.icon} size={15} />
              {tab.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400">
          <Icon name="arrowLeft" size={15} />
          Back to store
        </Link>
      </div>
      <Outlet />
    </div>
  );
}
