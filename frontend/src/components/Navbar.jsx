import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { resetCart } from '../store/slices/cartSlice';
import { resetWishlist } from '../store/slices/wishlistSlice';
import { resetOrders } from '../store/slices/orderSlice';
import { getInitials } from '../utils';
import ThemeToggle from './ThemeToggle';
import Icon from './Icons';

const linkBase = 'rounded-lg px-3 py-2 text-sm font-medium transition';
const desktopLink = ({ isActive }) => `${linkBase} ${
  isActive
    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
}`;
const iconLink = ({ isActive }) => `icon-btn ${isActive ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300' : ''}`;
const mobileLink = ({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
  isActive
    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
}`;

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((s) => s.auth);
  const { items } = useSelector((s) => s.cart);
  const { items: wishlistItems } = useSelector((s) => s.wishlist);
  const isAdmin = user?.role === 'ROLE_ADMIN';
  const cartCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const wishlistCount = wishlistItems.length;
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    const closeOnHistory = () => setMenuOpen(false);
    window.addEventListener('popstate', closeOnHistory);
    return () => window.removeEventListener('popstate', closeOnHistory);
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const value = query.trim();
    setMenuOpen(false);
    navigate(value ? `/products?search=${encodeURIComponent(value)}` : '/products');
  };

  const handleLogout = () => {
    dispatch(logout());
    dispatch(resetCart());
    dispatch(resetWishlist());
    dispatch(resetOrders());
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:gap-3 lg:px-8">
        <Link to="/" onClick={closeMenu} className="flex shrink-0 items-center gap-2.5" aria-label="QuickVend home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/30">
            <Icon name="bag" size={19} />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Quick<span className="text-indigo-600 dark:text-indigo-400">Vend</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main navigation">
          <NavLink to="/products" className={desktopLink}>Products</NavLink>
          {user && <NavLink to="/orders" className={desktopLink}>Orders</NavLink>}
          {isAdmin && <NavLink to="/admin" className={desktopLink}>Admin</NavLink>}
        </nav>

        <form onSubmit={handleSearch} className="relative ml-2 hidden max-w-xs flex-1 lg:block" role="search">
          <label htmlFor="nav-search" className="sr-only">Search products</label>
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            id="nav-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products…"
            className="input py-2 pl-10"
          />
        </form>

        <div className="ml-auto flex items-center gap-1">
          <div className="hidden items-center gap-1 md:flex">
            {user ? (
              <>
                <NavLink
                  to="/wishlist"
                  className={iconLink}
                  aria-label={`Wishlist, ${wishlistCount} ${wishlistCount === 1 ? 'item' : 'items'}`}
                  title="Wishlist"
                >
                  <Icon name="heart" size={19} />
                  {wishlistCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-slate-950">
                      {wishlistCount > 99 ? '99+' : wishlistCount}
                    </span>
                  )}
                </NavLink>
                <NavLink
                  to="/cart"
                  className={iconLink}
                  aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
                  title="Cart"
                >
                  <Icon name="cart" size={19} />
                  {cartCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-slate-950">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </NavLink>
                <NavLink
                  to="/profile"
                  title="My profile"
                  className={({ isActive }) => `ml-1 flex items-center gap-2 rounded-xl px-1.5 py-1.5 transition ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/60'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden max-w-[96px] truncate text-sm font-medium xl:inline">{user.name}</span>
                </NavLink>
                <button type="button" onClick={handleLogout} className="icon-btn" aria-label="Sign out" title="Sign out">
                  <Icon name="logout" size={18} />
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  state={location.state}
                  className={({ isActive }) => `${linkBase} ${
                    isActive
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400'
                  }`}
                >
                  Sign in
                </NavLink>
                <Link to="/register" state={location.state} className="btn btn-primary h-10 px-4">
                  Sign up
                </Link>
              </>
            )}
          </div>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="icon-btn md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={21} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 pb-5 pt-4 dark:border-slate-800 dark:bg-slate-950 md:hidden"
        >
          <form onSubmit={handleSearch} className="relative mb-4" role="search">
            <label htmlFor="mobile-search" className="sr-only">Search products</label>
            <Icon
              name="search"
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="mobile-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search products…"
              className="input pl-10"
            />
          </form>

          <nav className="space-y-1" aria-label="Mobile navigation">
            <NavLink to="/" end className={mobileLink} onClick={closeMenu}>
              <Icon name="home" size={18} /> Home
            </NavLink>
            <NavLink to="/products" className={mobileLink} onClick={closeMenu}>
              <Icon name="bag" size={18} /> Products
            </NavLink>
            {user && (
              <>
                <NavLink to="/wishlist" className={mobileLink} onClick={closeMenu}>
                  <Icon name="heart" size={18} /> Wishlist
                  {wishlistCount > 0 && (
                    <span className="ml-auto badge bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
                      {wishlistCount}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/cart" className={mobileLink} onClick={closeMenu}>
                  <Icon name="cart" size={18} /> Cart
                  {cartCount > 0 && (
                    <span className="ml-auto badge bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {cartCount}
                    </span>
                  )}
                </NavLink>
                <NavLink to="/orders" className={mobileLink} onClick={closeMenu}>
                  <Icon name="truck" size={18} /> My orders
                </NavLink>
                <NavLink to="/profile" className={mobileLink} onClick={closeMenu}>
                  <Icon name="user" size={18} /> Profile
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={mobileLink} onClick={closeMenu}>
                    <Icon name="layout" size={18} /> Admin dashboard
                  </NavLink>
                )}
              </>
            )}
          </nav>

          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-1">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {getInitials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn btn-secondary w-full text-rose-600 dark:text-rose-400">
                  <Icon name="logout" size={17} /> Sign out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" state={location.state} onClick={closeMenu} className="btn btn-secondary flex-1">
                  Sign in
                </Link>
                <Link to="/register" state={location.state} onClick={closeMenu} className="btn btn-primary flex-1">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
