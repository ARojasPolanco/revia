import { DB_HEALTH_URL } from './api';

const PING_TIMEOUT_MS = 8_000;
const RETRY_INTERVAL_MS = 2_000;
const GIVE_UP_MS = 90_000;

let settled = false;
let warmup: Promise<void> | null = null;

type PingResult = 'ready' | 'retry' | 'unavailable';

async function pingDatabase(): Promise<PingResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);

  try {
    const response = await fetch(DB_HEALTH_URL, {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (response.ok) {
      return 'ready';
    }

    // A 404 means this API build does not expose the DB health endpoint yet.
    // Waiting for it would block the feed forever, so fail open.
    if (response.status === 404) {
      return 'unavailable';
    }

    return 'retry';
  } catch {
    return 'retry';
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Keeps pinging the API until the database answers or the grace period ends.
 * The same promise is shared by the intro screen and the home feed so the DB
 * is woken once, not once per request.
 */
export function startDatabaseWarmup(): Promise<void> {
  if (settled) {
    return Promise.resolve();
  }

  if (warmup) {
    return warmup;
  }

  const startedAt = Date.now();

  warmup = (async () => {
    while (true) {
      const result = await pingDatabase();

      if (result !== 'retry') {
        break;
      }

      if (Date.now() - startedAt >= GIVE_UP_MS) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, RETRY_INTERVAL_MS));
    }

    settled = true;
  })();

  return warmup;
}
