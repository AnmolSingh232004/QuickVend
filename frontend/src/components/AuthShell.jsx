import { Link } from 'react-router-dom';
import Icon from './Icons';

const HIGHLIGHTS = [
  { icon: 'shield', title: 'Secure checkout', text: 'Razorpay payments and Cash on Delivery' },
  { icon: 'truck', title: 'Order tracking', text: 'Follow every order from placed to delivered' },
  { icon: 'ticket', title: 'Coupon savings', text: 'Apply discount codes at checkout' },
];

export default function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30 lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-8 text-white lg:flex">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-violet-400/20 blur-2xl" aria-hidden="true" />

        <Link to="/" className="relative flex items-center gap-2.5" aria-label="QuickVend home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <Icon name="bag" size={20} />
          </span>
          <span className="text-xl font-extrabold tracking-tight">QuickVend</span>
        </Link>

        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-200">
            Everyday essentials, delivered
          </p>
          <p className="mt-2 text-2xl font-bold leading-snug tracking-tight">
            Everything you need, in one clean storefront.
          </p>
          <ul className="mt-6 space-y-3.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon name={item.icon} size={16} />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{item.title}</span>
                  <span className="block text-xs text-indigo-100/90">{item.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-indigo-100/80">
          Spring Boot API · React 19 · Razorpay
        </p>
      </aside>

      <div className="p-6 sm:p-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-2.5 lg:hidden" aria-label="QuickVend home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <Icon name="bag" size={18} />
          </span>
          <span className="text-lg font-extrabold tracking-tight">QuickVend</span>
        </Link>

        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && (
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}

        {children}
      </div>
    </div>
  );
}
