import { createClient, type RedisClientType } from 'redis';
import { createHash } from 'node:crypto';
import RedisStore from 'rate-limit-redis';
import type { Store } from 'express-rate-limit';

/**
 * Shared state for running more than one copy of this server.
 *
 * Two things in this application were process-local and silently wrong the moment a
 * second instance existed:
 *
 *  - Rate limits. express-rate-limit's default store is a Map in one process, so behind
 *    a load balancer every ceiling is effectively multiplied by the instance count, and
 *    a restart forgets everything anyone had spent.
 *  - The chess event stream. Subscribers live in a Map keyed by room, so two players
 *    routed to different instances hold streams that never hear each other's moves. The
 *    game is correct in the database and frozen on both screens.
 *
 * Redis is optional. A single-instance deployment — which is what this programme runs
 * today — behaves exactly as before without it. What is not optional is knowing which
 * mode you are in, so `describe()` states it and the server logs it at startup.
 */
export interface Cluster {
  /** Whether this adapter actually shares state with other server processes. */
  readonly shared: boolean;
  /** Rate-limit store, or undefined to use the library's in-process default. */
  rateLimitStore(prefix: string): Store | undefined;
  /** Relays an event to every other instance. Resolves immediately when unclustered. */
  publish(channel: string, payload: string): Promise<void>;
  /** Delivers events other instances published. Returns an unsubscribe function. */
  subscribe(channel: string, handler: (payload: string) => void): Promise<() => void>;
  describe(): string;
  close(): Promise<void>;
}

/** The single-process default: no shared state, and honest about it. */
export function localCluster(): Cluster {
  return {
    shared: false,
    rateLimitStore: () => undefined,
    publish: async () => {},
    subscribe: async () => () => {},
    describe: () => 'single instance (no REDIS_URL): rate limits and the chess stream are process-local',
    close: async () => {},
  };
}

/**
 * Connects to Redis, or throws.
 *
 * Deliberately fails rather than falling back. A silent downgrade to process-local state
 * is the worst outcome available: the deployment looks clustered, the limits are wrong
 * by a factor of the instance count, and nothing says so.
 */
export async function redisCluster(url: string, scope = 'default'): Promise<Cluster> {
  // A shared managed Redis service may hold staging and production. Scope every key and
  // channel to the public origin without putting that origin itself into Redis metadata.
  const namespace = `leap:${createHash('sha256').update(scope).digest('hex').slice(0, 16)}`;
  const scoped = (name: string) => `${namespace}:${name}`;
  const client: RedisClientType = createClient({ url });
  // A dropped connection must not take the process down. node-redis reconnects on its
  // own; an unhandled 'error' event is what would otherwise crash it.
  client.on('error', error => console.error(JSON.stringify({
    event: 'redis.error', message: error instanceof Error ? error.message : 'unknown' })));
  try {
    await client.connect();
  } catch (error) {
    // connect() may leave its reconnect loop alive after rejecting. This is startup,
    // so there is no useful degraded state to preserve.
    client.destroy();
    throw error;
  }

  // Pub/sub needs its own connection: a subscribed client cannot run ordinary commands.
  const subscriber = client.duplicate();
  subscriber.on('error', error => console.error(JSON.stringify({
    event: 'redis.subscriber.error', message: error instanceof Error ? error.message : 'unknown' })));
  try {
    await subscriber.connect();
  } catch (error) {
    subscriber.destroy();
    await client.close().catch(() => client.destroy());
    throw error;
  }

  return {
    shared: true,
    rateLimitStore: (prefix: string) => new RedisStore({
      prefix: `${scoped(`rl:${prefix}`)}:`,
      sendCommand: (...args: string[]) => client.sendCommand(args) as never,
    }) as unknown as Store,
    publish: async (channel, payload) => { await client.publish(scoped(channel), payload); },
    subscribe: async (channel, handler) => {
      const listener = (message: string) => handler(message);
      const scopedChannel = scoped(channel);
      await subscriber.subscribe(scopedChannel, listener);
      return () => { void subscriber.unsubscribe(scopedChannel, listener).catch(() => {}); };
    },
    describe: () => 'clustered via Redis: rate limits and the chess stream are shared across instances',
    close: async () => {
      await subscriber.quit().catch(() => {});
      await client.quit().catch(() => {});
    },
  };
}

/** Builds the cluster this process should use from the environment. */
export async function openCluster(redisUrl: string | undefined, scope = 'default'): Promise<Cluster> {
  return redisUrl ? redisCluster(redisUrl, scope) : localCluster();
}
