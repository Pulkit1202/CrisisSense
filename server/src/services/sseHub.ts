import type { ServerResponse } from 'node:http';

export type CrisisEventType =
  | 'connected'
  | 'queue_updated'
  | 'resource_updated'
  | 'alert_created'
  | 'alert_acknowledged'
  | 'demo_reset';

export class SseHub {
  private readonly clients = new Set<ServerResponse>();

  addClient(res: ServerResponse): () => void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive'
    });

    this.clients.add(res);
    this.sendToClient(res, 'connected', {
      status: 'connected',
      timestamp: new Date().toISOString()
    });

    const cleanup = () => {
      this.clients.delete(res);
    };

    res.on('close', cleanup);
    res.on('error', cleanup);

    return cleanup;
  }

  broadcast(event: CrisisEventType, payload: unknown): void {
    for (const client of this.clients) {
      if (client.writableEnded || client.destroyed) {
        this.clients.delete(client);
        continue;
      }
      this.sendToClient(client, event, payload);
    }
  }

  clientCount(): number {
    return this.clients.size;
  }

  private sendToClient(res: ServerResponse, event: CrisisEventType, payload: unknown): void {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  }
}
