import type { Response } from 'express';
import type { Cluster } from './cluster';

/**
 * Server-Sent Events hub for chess rooms.
 *
 * Each open game previously polled the API every two seconds, and every poll ran a write
 * (the timeout sweep) plus two selects against a small connection pool. Forty concurrent
 * games meant twenty write-transactions per second to observe a board that usually had
 * not changed. Subscribers now hold one connection and the server pushes on change.
 *
 * SSE rather than WebSocket: it is plain HTTP, needs no second protocol path or sticky
 * session story, survives proxies that mangle upgrades, and reconnects on its own.
 */
export interface ChessStream {
  /** Resolves once the cross-instance relay is listening, or rejects startup. */
  ready(): Promise<void>;
  subscribe(roomId: string, res: Response): () => void;
  publish(roomId: string, event: string, payload: unknown): void;
  /**
   * How many browsers this process is streaming this room to.
   *
   * Callers use it to skip building a payload nobody is waiting for. When the server is
   * clustered that shortcut is wrong — another instance may hold the only subscriber —
   * so a clustered stream reports the room as watched whenever it might be.
   */
  subscriberCount(roomId: string): number;
  close(): void;
}

/** A room event as it travels between instances. */
interface RelayFrame { roomId: string; event: string; payload: unknown; from: string }

const HEARTBEAT_MS = 25_000;

const RELAY_CHANNEL = 'leap:chess:rooms';

export function createChessStream(cluster?: Cluster): ChessStream {
  const rooms = new Map<string, Set<Response>>();
  const shared = cluster?.shared === true;
  // Identifies this process so a relayed frame is not written back to the subscribers
  // that already received it directly.
  const instanceId = Math.random().toString(36).slice(2);
  let unrelay: (() => void) | undefined;
  let closed = false;

  const writeLocal = (roomId: string, event: string, payload: unknown) => {
    const subscribers = rooms.get(roomId);
    if (!subscribers?.size) return;
    const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of subscribers) {
      try { res.write(frame); } catch { subscribers.delete(res); }
    }
  };

  const relayReady = shared ? cluster.subscribe(RELAY_CHANNEL, message => {
      try {
        const frame = JSON.parse(message) as RelayFrame;
        if (frame.from === instanceId) return;
        writeLocal(frame.roomId, frame.event, frame.payload);
      } catch { /* a malformed frame is dropped rather than crashing the relay */ }
    }).then(stop => {
      // Startup awaits ready(), but retaining this guard keeps close() correct for unit
      // tests and callers that deliberately construct and immediately dispose a stream.
      if (closed) stop(); else unrelay = stop;
    }) : Promise.resolve();

  // Proxies and load balancers drop idle connections. A comment frame is not delivered
  // to onmessage handlers, so it keeps the pipe warm without the client seeing anything.
  const heartbeat = setInterval(() => {
    for (const subscribers of rooms.values()) {
      for (const res of subscribers) {
        try { res.write(': keep-alive\n\n'); } catch { /* the unsubscribe handler will clean up */ }
      }
    }
  }, HEARTBEAT_MS);
  // Never hold the process open for a heartbeat, which would hang tests and shutdown.
  heartbeat.unref?.();

  return {
    ready: () => relayReady,

    subscribe(roomId, res) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Connection', 'keep-alive');
      // Without this an intermediary that buffers responses would hold every event
      // until the stream ends, which for SSE is never.
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
      // Tell the browser to wait a moment before reconnecting after a drop.
      res.write('retry: 3000\n\n');

      const subscribers = rooms.get(roomId) ?? new Set<Response>();
      subscribers.add(res);
      rooms.set(roomId, subscribers);

      let released = false;
      const unsubscribe = () => {
        if (released) return;
        released = true;
        const current = rooms.get(roomId);
        if (!current) return;
        current.delete(res);
        if (current.size === 0) rooms.delete(roomId);
      };
      res.on('close', unsubscribe);
      return unsubscribe;
    },

    publish(roomId, event, payload) {
      writeLocal(roomId, event, payload);
      // Relayed even when this instance has no local subscriber: the other player may be
      // watching from a different one, and their move is exactly the event they need.
      if (shared) {
        void cluster.publish(RELAY_CHANNEL, JSON.stringify({ roomId, event, payload, from: instanceId } satisfies RelayFrame))
          .catch(error => console.error(JSON.stringify({
            event: 'chess.relay.publish_failed',
            message: error instanceof Error ? error.message : 'unknown',
          })));
      }
    },

    subscriberCount(roomId) {
      const local = rooms.get(roomId)?.size ?? 0;
      // Redis pub/sub does not expose remote subscription counts. In shared mode a zero
      // here only means "nobody on this process", so always keep the publish path alive.
      // This deliberately spends one small database read rather than dropping the first
      // move after a player connects to another instance.
      if (local === 0 && shared) return 1;
      return local;
    },

    close() {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unrelay?.();
      for (const subscribers of rooms.values()) {
        for (const res of subscribers) { try { res.end(); } catch { /* already gone */ } }
      }
      rooms.clear();
    },
  };
}
