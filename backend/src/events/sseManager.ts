import type { Response } from "express";

type SSEClient = {
  id: string;
  res: Response;
  channels: Set<string>;
};

const clients = new Map<string, SSEClient>();

let clientCounter = 0;

export function addClient(
  res: Response,
  channels: string[] = [],
): string {
  const id = `sse-${++clientCounter}`;
  const client: SSEClient = {
    id,
    res,
    channels: new Set(channels),
  };
  clients.set(id, client);

  res.on("close", () => {
    clients.delete(id);
  });

  return id;
}

export function subscribeToChannel(clientId: string, channel: string): void {
  const client = clients.get(clientId);
  if (client) {
    client.channels.add(channel);
  }
}

export function unsubscribeFromChannel(clientId: string, channel: string): void {
  const client = clients.get(clientId);
  if (client) {
    client.channels.delete(channel);
  }
}

export function emitEvent(
  channel: string,
  event: string,
  data: unknown,
): void {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

  for (const client of clients.values()) {
    if (client.channels.has(channel) || client.channels.has("*")) {
      try {
        client.res.write(payload);
      } catch {
        clients.delete(client.id);
      }
    }
  }
}

export function broadcast(event: string, data: unknown): void {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

  for (const client of clients.values()) {
    try {
      client.res.write(payload);
    } catch {
      clients.delete(client.id);
    }
  }
}

export function getClientCount(): number {
  return clients.size;
}
