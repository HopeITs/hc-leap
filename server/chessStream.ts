import type { Response } from 'express';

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
  subscribe(roomId: string, res: Response): () => void;
  publish(roomId: string, event: string, payload: unknown): void;
  subscriberCount(roomId: string): number;
  close(): void;
}

const HEARTBEAT_MS = 25_000;

export function createChessStream(): ChessStream {
  const rooms = new Map<string, Set<Response>>();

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
      const subscribers = rooms.get(roomId);
      if (!subscribers?.size) return;
      const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
      for (const res of subscribers) {
        try { res.write(frame); } catch { subscribers.delete(res); }
      }
    },

    subscriberCount(roomId) {
      return rooms.get(roomId)?.size ?? 0;
    },

    close() {
      clearInterval(heartbeat);
      for (const subscribers of rooms.values()) {
        for (const res of subscribers) { try { res.end(); } catch { /* already gone */ } }
      }
      rooms.clear();
    },
  };
}
