import { Router, Request, Response } from 'express';
import { redisSubscriber, REDIS_CHANNELS } from '../config/redis';
import { ImportProgressEvent } from '../queues/importWorker';

const router = Router();

interface SSEClient {
  id: string;
  res: Response;
}

const clients: Map<string, SSEClient> = new Map();
let isSubscribed = false;

async function ensureRedisSubscription(): Promise<void> {
  if (isSubscribed) return;

  await redisSubscriber.subscribe(REDIS_CHANNELS.IMPORT_PROGRESS, (err) => {
    if (err) {
      console.error('redis subscribe error:', err);
    } else {
      console.log(`sse subscribed ${REDIS_CHANNELS.IMPORT_PROGRESS}`);
    }
  });

  redisSubscriber.on('message', (_channel: string, message: string) => {
    try {
      const event: ImportProgressEvent = JSON.parse(message);
      broadcastToClients(event);
    } catch {
      /* ignore */
    }
  });

  isSubscribed = true;
}

function broadcastToClients(event: ImportProgressEvent): void {
  const data = `data: ${JSON.stringify(event)}\n\n`;
  const deadClients: string[] = [];

  clients.forEach((client, id) => {
    try {
      client.res.write(data);
    } catch {
      deadClients.push(id);
    }
  });

  deadClients.forEach((id) => clients.delete(id));
}

router.get('/', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const clientId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  clients.set(clientId, { id: clientId, res });

  console.log(`sse connect ${clientId} (${clients.size} clients)`);

  res.write(`event: connected\ndata: ${JSON.stringify({ clientId })}\n\n`);

  await ensureRedisSubscription();

  const heartbeatInterval = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      clearInterval(heartbeatInterval);
      clients.delete(clientId);
    }
  }, 30_000);

  req.on('close', () => {
    clearInterval(heartbeatInterval);
    clients.delete(clientId);
    console.log(`sse disconnect ${clientId} (${clients.size} clients)`);
  });
});

export { router as sseRoutes };
