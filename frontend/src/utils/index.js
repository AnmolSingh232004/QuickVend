const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(value) {
  const num = Number(value);
  return Number.isFinite(num) ? priceFormatter.format(num) : '₹0';
}

export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function apiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.error) return data.error;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return first;
  }
  return fallback;
}

export function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?';
}

export function redirectFrom(state) {
  const from = state?.from;
  if (
    from &&
    typeof from.pathname === 'string' &&
    from.pathname.startsWith('/') &&
    !from.pathname.startsWith('//') &&
    !from.pathname.startsWith('/login') &&
    !from.pathname.startsWith('/register')
  ) {
    return from.pathname + (from.search || '');
  }
  return '/';
}

export function isTokenValid(token) {
  if (!token) return false;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));
    return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function getRecentlyViewed() {
  const ids = readJSON('recentlyViewed', []);
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'number') : [];
}

export function addRecentlyViewed(id) {
  const updated = [id, ...getRecentlyViewed().filter((rid) => rid !== id)].slice(0, 10);
  try {
    localStorage.setItem('recentlyViewed', JSON.stringify(updated));
  } catch {
    /* ignore storage errors */
  }
}
