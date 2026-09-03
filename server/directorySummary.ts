/**
 * A short-lived cache for the directory's programme-wide summary (finding L-04).
 *
 * One directory page load ran seven queries. Two of them describe the page. The other
 * five — the matching total, the status counts, the role counts, the city list, the group
 * list and the per-group chart — describe the whole programme and are deliberately
 * independent of which page you are looking at. They were recomputed from scratch on
 * every page turn, so walking a large roster meant re-counting the entire roster once per
 * page, for numbers that had not moved.
 *
 * Two properties make this safe rather than merely fast:
 *
 * 1. The key includes the actor's full authorization scope. The summary is scoped data —
 *    a city administrator's totals are not the owner's — so a cache keyed on anything
 *    less would serve one administrator another's numbers. That is a data leak, not a
 *    stale count, which is why the key is built from the same values the SQL scope uses.
 *
 * 2. It is invalidated on write, not merely expired. An administrator who approves
 *    somebody and then sees the old pending tally will approve them again; a few seconds
 *    of staleness is not acceptable on the screen where the action was just taken. Every
 *    route that changes a count clears the cache, and the TTL is only a backstop for
 *    changes that arrive from somewhere else.
 *
 * Deliberately in-process. In a clustered deployment each instance keeps its own copy, so
 * a write on one instance leaves another's cache stale until the TTL expires — bounded by
 * TTL_MS below, which is why that number is small. Moving this to Redis would make it
 * exact, and is worth doing if this ever runs behind more than a couple of instances.
 */

/** How long an uninvalidated entry may be served. Small, because it is a backstop. */
const TTL_MS = 5_000;

/** Bounds memory: one entry per distinct authorization scope, not per user. */
const MAX_ENTRIES = 200;

interface Entry<T> { value: T; expiresAt: number }

export interface SummaryCache<T> {
  /** Returns the cached value for this scope, or computes and stores it. */
  resolve(key: string, compute: () => Promise<T>): Promise<T>;
  /** Drops everything. Called whenever a write changes what the summary would say. */
  invalidate(): void;
  /** Entries currently held. Exposed so the eviction bound is testable. */
  size(): number;
}

export function createSummaryCache<T>(now: () => number = Date.now): SummaryCache<T> {
  const entries = new Map<string, Entry<T>>();
  // Requests in flight, so a burst of page loads for one scope triggers one computation
  // rather than one per request. Without this the cache does nothing for the case it
  // most needs to help: a cohort opening the directory at the same moment.
  const inFlight = new Map<string, Promise<T>>();

  return {
    async resolve(key, compute) {
      const hit = entries.get(key);
      if (hit && hit.expiresAt > now()) return hit.value;
      const pending = inFlight.get(key);
      if (pending) return pending;

      const promise = compute().then(value => {
        // Oldest-first eviction. The map preserves insertion order, so the first key is
        // the least recently computed.
        if (entries.size >= MAX_ENTRIES) {
          const oldest = entries.keys().next();
          if (!oldest.done) entries.delete(oldest.value);
        }
        entries.set(key, { value, expiresAt: now() + TTL_MS });
        return value;
      }).finally(() => { inFlight.delete(key); });

      inFlight.set(key, promise);
      return promise;
    },
    invalidate() { entries.clear(); },
    size() { return entries.size; },
  };
}
