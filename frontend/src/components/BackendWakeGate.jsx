import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  IS_REMOTE_BACKEND,
  WAKE_ENABLED,
  getWakeState,
  retryWakeNow,
  subscribeWake,
  wakeBackend,
} from '../api/backendWake';

const GRACE_MS = 800;
const HINT_AFTER_MS = 180_000;

function useWakeState() {
  return useSyncExternalStore(subscribeWake, getWakeState, getWakeState);
}

function formatElapsed(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

function WakeScreen({ wake, now }) {
  const elapsed = wake.startedAt ? Math.max(0, now - wake.startedAt) : 0;
  const showHint = elapsed >= HINT_AFTER_MS;
  const { dbDown } = wake;

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen box-border flex flex-col items-center justify-center gap-3.5 px-6 py-10 text-center bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300"
    >
      <div
        className="h-10 w-10 rounded-full border-4 border-indigo-100 dark:border-indigo-900 border-t-indigo-600 animate-spin"
        aria-hidden="true"
      />
      <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
        {dbDown ? 'Database is waking up…' : 'Waking up the server…'}
      </h1>
      <p className="max-w-md text-sm leading-relaxed">
        {dbDown ? (
          <>
            The server is up, but it can&apos;t reach its database. If you use Aiven&apos;s
            free PostgreSQL, it may have been powered off after inactivity — open the Aiven
            console and click <strong>Power on</strong>. This page keeps checking automatically.
          </>
        ) : (
          <>
            QuickVend&apos;s free-tier backend sleeps when nobody visits. The first load can
            take 1–2 minutes. This page continues automatically — no need to refresh or redeploy.
          </>
        )}
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Elapsed {formatElapsed(elapsed)}
        {wake.attempts > 1 ? ` · attempt ${wake.attempts}` : ''}
      </p>
      {showHint && (
        <p className="max-w-md text-xs leading-relaxed text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
          {IS_REMOTE_BACKEND ? (
            <>
              Taking longer than usual. Check Render → <strong>quickvend-backend</strong> →
              Logs to see if the instance is booting, and make sure your Aiven PostgreSQL
              service is powered on.
            </>
          ) : (
            <>Taking longer than usual. Make sure the backend is running and reachable.</>
          )}
        </p>
      )}
      {showHint && (
        <button
          type="button"
          onClick={retryWakeNow}
          className="mt-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Retry now
        </button>
      )}
    </div>
  );
}

export default function BackendWakeGate({ children }) {
  const wake = useWakeState();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (WAKE_ENABLED) wakeBackend();
  }, []);

  useEffect(() => {
    if (wake.status !== 'waiting') return undefined;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [wake.status]);

  // Once the app has loaded after the first successful wake, keep it mounted
  // during later wake cycles so page state isn't lost; just overlay the wake UI.
  const appReady = !WAKE_ENABLED || wake.everReady;
  const elapsed = wake.startedAt ? Math.max(0, now - wake.startedAt) : 0;
  const showReWakeOverlay =
    appReady && wake.status === 'waiting' && elapsed >= GRACE_MS;

  if (!appReady) {
    return <WakeScreen wake={wake} now={now} />;
  }

  return (
    <>
      {children}
      {showReWakeOverlay && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-gray-50 dark:bg-gray-950">
          <WakeScreen wake={wake} now={now} />
        </div>
      )}
    </>
  );
}
