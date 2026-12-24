import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES = [
  ['/products/', 'Product details'],
  ['/products', 'Shop all products'],
  ['/cart', 'Your cart'],
  ['/checkout', 'Checkout'],
  ['/orders', 'My orders'],
  ['/profile', 'My profile'],
  ['/wishlist', 'My wishlist'],
  ['/login', 'Sign in'],
  ['/register', 'Create account'],
  ['/admin/products', 'Manage products'],
  ['/admin/categories', 'Manage categories'],
  ['/admin/orders', 'Manage orders'],
  ['/admin/coupons', 'Manage coupons'],
  ['/admin', 'Admin dashboard'],
];

function titleFor(pathname) {
  const match = ROUTE_TITLES.find(([prefix]) =>
    prefix.endsWith('/') ? pathname.startsWith(prefix) : pathname === prefix
  );
  return match ? `${match[1]} · QuickVend` : 'QuickVend — Shop everyday essentials';
}

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.title = titleFor(pathname);
  }, [pathname]);

  return null;
}
