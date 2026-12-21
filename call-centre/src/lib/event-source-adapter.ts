import type { StreamEnvelope } from "./contracts";

export type EventListener = (event: StreamEnvelope) => void;

/** Pluggable upstream for call-centre events (mock or OpenClaw gateway). */
export interface EventSourceAdapter {
  readonly name: string;
  start(listeners: Set<EventListener>): () => void;
}

/**
 * Stub for a future OpenClaw gateway on a private network.
 * Set OPENCLAW_EVENTS_URL to the gateway SSE/WS base (no credentials in repo).
 */
export class OpenClawEventAdapter implements EventSourceAdapter {
  readonly name = "openclaw";

  constructor(private readonly eventsUrl: string) {}

  start(_listeners: Set<EventListener>): () => void {
    void _listeners;
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `[OpenClawEventAdapter] Stub only — connect SSE from ${this.eventsUrl} when implemented.`,
      );
    }
    return () => {};
  }
}

import { MockEventSourceAdapter } from "./mock-source";

export function resolveEventSourceAdapter(): EventSourceAdapter {
  const openclawUrl = process.env.OPENCLAW_EVENTS_URL?.trim();
  if (openclawUrl) {
    return new OpenClawEventAdapter(openclawUrl);
  }
  return new MockEventSourceAdapter();
}