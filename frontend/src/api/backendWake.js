// Tracks and wakes the free-tier Render backend.
//
// The health probe goes DIRECTLY to the backend (not through the Vercel
// rewrite) so the proxy's 120s timeout cannot cut the cold-start wait short.
// If the direct probe keeps failing fast (e.g. blocked network or CORS issue),
// we fall back to the same-origin /api/health proxy path.

// Set by the inline script in index.html (single source of truth for the
// Render backend URL, which is also pinged before this bundle loads).
const rawBackendUrl =
  (typeof window !== 'undefined' && window.__QUICKVEND_BACKEND_URL__) || '';
const BACKEND_URL = String(rawBackendUrl).replace(/\/+$/, '');

export const IS_REMOTE_BACKEND = BACKEND_URL.length > 0;
// The wake gate only makes sense for a deployed remote backend (Render);
// local dev/preview has no sleeping server to wake.
export const WAKE_ENABLED = import.meta.env.PROD && IS_REMOTE_BACKEND;
export const HEALTH_URL = `${BACKEND_URL}/api/health`;
const PROXY_HEALTH_URL = '/api/health';

const ATTEMPT_TIMEOUT_MS = 150_000;
const RETRY_DELAY_MS = 2_500;
const DB_DOWN_RETRY_MS = 5_000;
const FAST_FAILURE_MS = 3_000;
const FAST_FAILURES_BEFORE_PROXY = 2;
const STALE_AFTER_MS = 12 * 60 * 1000;

let state = {
  status: 'idle', // 'idle' | 'waiting' | 'ready'
  startedAt: null,
  attempts: 0,
  dbDown: false,
  lastReadyAt: 0,
  everReady: false,
};

const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribeWake(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getWakeState() {
  return state;
}

let wakePromise = null;
let activeController = null;
let retryDelayCancel = null;
let skipDelay = false;

function initialStartedAt() {
  if (
    typeof window !== 'undefined' &&
    typeof window.__QUICKVEND_WAKE_STARTED_AT__ === 'number'
  ) {
    return window.__QUICKVEND_WAKE_STARTED_AT__;
  }
  return Date.now();
}

function waitDelay(ms) {
  if (skipDelay) {
    skipDelay = false;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      if (retryDelayCancel === finish) retryDelayCancel = null;
      resolve();
    };
    const timer = setTimeout(finish, ms);
    retryDelayCancel = finish;
  });
}

/** Abort the current probe and try again immediately. */
export function retryWakeNow() {
  if (activeController) activeController.abort();
  if (retryDelayCancel) {
    const finish = retryDelayCancel;
    skipDelay = false;
    finish();
  } else {
    skipDelay = true;
  }
}

async function checkHealth(url) {
  const controller = new AbortController();
  activeController = controller;
  const timeout = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') || '';
    let data = null;
    if (contentType.includes('application/json')) {
      try {
        data = await res.json();
      } catch {
        data = null;
      }
    }
    if (res.ok && data?.status === 'UP') return { ok: true, reachable: true };
    if (res.status === 503 && data?.status === 'DOWN') {
      return { ok: false, dbDown: true, reachable: true };
    }
    return { ok: false, dbDown: false, reachable: true };
  } catch {
    // A fetch rejection is either a network/CORS failure, an abort from
    // retryWakeNow(), or our own attempt timeout.
    return {
      ok: false,
      dbDown: false,
      reachable: false,
      aborted: controller.signal.aborted,
    };
  } finally {
    clearTimeout(timeout);
    if (activeController === controller) activeController = null;
  }
}

async function runWakeLoop() {
  let attempts = 0;
  let fastFailures = 0;
  const canFallbackToProxy = HEALTH_URL !== PROXY_HEALTH_URL;

  while (true) {
    attempts += 1;
    setState({ attempts });

    const useProxy =
      canFallbackToProxy && fastFailures >= FAST_FAILURES_BEFORE_PROXY;
    const probeUrl = useProxy ? PROXY_HEALTH_URL : HEALTH_URL;
    const attemptStarted = Date.now();

    const result = await checkHealth(probeUrl);
    if (result.ok) {
      setState({
        status: 'ready',
        dbDown: false,
        lastReadyAt: Date.now(),
        everReady: true,
      });
      return { ok: true };
    }

    setState({ dbDown: result.dbDown });

    if (useProxy) {
      // Keep probing through the proxy once we've switched to it.
      fastFailures = FAST_FAILURES_BEFORE_PROXY;
    } else if (result.reachable) {
      // The direct Render URL answered (502/503/HTML while booting, or 503
      // because the DB is down) — direct probing works, keep using it.
      fastFailures = 0;
    } else if (!result.aborted && Date.now() - attemptStarted < FAST_FAILURE_MS) {
      // Fast network/CORS-style rejection: maybe the direct origin is blocked.
      fastFailures += 1;
    } else if (!result.aborted) {
      fastFailures = 0;
    }

    await waitDelay(result.dbDown ? DB_DOWN_RETRY_MS : RETRY_DELAY_MS);
  }
}

/**
 * Ensure the backend is awake.
 * - Joins an in-progress wake if there is one.
 * - Resolves immediately when already healthy, unless `recheck` is true
 *   (or the backend is not known to be ready).
 */
export function wakeBackend({ recheck = false } = {}) {
  if (!WAKE_ENABLED) return Promise.resolve({ ok: true });
  if (state.status === 'waiting' && wakePromise) return wakePromise;
  if (!recheck && state.status === 'ready') return Promise.resolve({ ok: true });

  setState({
    status: 'waiting',
    startedAt: state.status === 'idle' ? initialStartedAt() : Date.now(),
    attempts: 0,
    dbDown: false,
  });
  wakePromise = runWakeLoop();
  return wakePromise;
}

function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/**
 * Called before API requests (and when Login/Register mount).
 * Only probes the backend when it might be asleep: a successful health check
 * means Render received traffic, so it cannot have slept within the last
 * 12 minutes (Render sleeps after 15 minutes without inbound traffic).
 */
export async function ensureBackendReady() {
  if (!WAKE_ENABLED || isOffline()) return;
  if (state.status === 'waiting' && wakePromise) {
    await wakePromise;
    return;
  }
  if (
    state.status === 'ready' &&
    Date.now() - state.lastReadyAt <= STALE_AFTER_MS
  ) {
    return;
  }
  await wakeBackend({ recheck: true });
}
