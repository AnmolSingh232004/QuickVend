import { Link } from 'react-router-dom';
import Icon from './Icons';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <Icon name="bag" size={19} />
            </span>
            <span className="text-lg font-extrabold tracking-tight">Quick<span className="text-indigo-600 dark:text-indigo-400">Vend</span></span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            A modern storefront for everyday essentials — built with Spring Boot, React and Razorpay,
            with cash on delivery and order tracking.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">Shop</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500 dark:text-slate-400">
            <li><Link to="/products" className="hover:text-indigo-600 dark:hover:text-indigo-400">All products</Link></li>
            <li><Link to="/wishlist" className="hover:text-indigo-600 dark:hover:text-indigo-400">Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-indigo-600 dark:hover:text-indigo-400">Cart</Link></li>
            <li><Link to="/orders" className="hover:text-indigo-600 dark:hover:text-indigo-400">My orders</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">Account</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500 dark:text-slate-400">
            <li><Link to="/profile" className="hover:text-indigo-600 dark:hover:text-indigo-400">Profile</Link></li>
            <li><Link to="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400">Login</Link></li>
            <li><Link to="/register" className="hover:text-indigo-600 dark:hover:text-indigo-400">Create account</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} QuickVend. All rights reserved.</p>
          <p>Secure payments via Razorpay · Cash on Delivery</p>
        </div>
      </div>
    </footer>
  );
}
