import axios from 'axios';
import { WAKE_ENABLED, ensureBackendReady, wakeBackend } from './backendWake';

const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const WAKE_RETRY_PATHS = ['/auth/login', '/auth/register'];

function isWakeRetryable(config) {
  if (!config) return false;
  const method = (config.method || 'get').toLowerCase();
  if (method === 'get') return true;
  const url = config.url || '';
  return WAKE_RETRY_PATHS.some((path) => url.startsWith(path));
}

function isWakeError(error) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (!error.response) return true;
  return RETRYABLE_STATUSES.has(error.response.status);
}

const API = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

API.interceptors.request.use(async (config) => {
  // If the backend may be asleep (or a wake is already running), wait for it
  // before sending the request so it doesn't hang behind Vercel's 120s cutoff.
  if (WAKE_ENABLED) {
    await ensureBackendReady();
  }
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers.delete === 'function') {
      config.headers.delete('Content-Type');
    } else {
      delete config.headers['Content-Type'];
    }
  }
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      WAKE_ENABLED &&
      original &&
      !original._wakeRetried &&
      isWakeRetryable(original) &&
      isWakeError(error)
    ) {
      original._wakeRetried = true;
      await wakeBackend({ recheck: true });
      return API(original);
    }
    const failedUrl = String(error.config?.url || '');
    if (
      error.response?.status === 401 &&
      error.config?.headers?.Authorization &&
      !failedUrl.startsWith('/auth/')
    ) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default API;
