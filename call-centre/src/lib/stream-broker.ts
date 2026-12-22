import type { StreamEnvelope } from "./contracts";
import {
  resolveEventSourceAdapter,
  type EventListener,
} from "./event-source-adapter";

type ClientSubscriber = {
  id: string;
  sessionFilter: string | null;
  send: (line: string) => void;
  close: () => void;
};

const globalKey = "__studex_call_centre_broker__";

type BrokerState = {
  listeners: Set<EventListener>;
  clients: Map<string, ClientSubscriber>;
  stopUpstream: (() => void) | null;
};

function getState(): BrokerState {
  const g = globalThis as typeof globalThis & { [globalKey]?: BrokerState };
  if (!g[globalKey]) {
    g[globalKey] = {
      listeners: new Set(),
      clients: new Map(),
      stopUpstream: null,
    };
  }
  return g[globalKey]!;
}

function envelopeToSse(envelope: StreamEnvelope): string {
  return `data: ${JSON.stringify(envelope)}\n\n`;
}

function fanOut(envelope: StreamEnvelope) {
  const state = getState();
  const payload = envelopeToSse(envelope);
  for (const [id, client] of state.clients) {
    if (client.sessionFilter) {
      const sessionId =
        envelope.type === "transcript"
          ? envelope.data.session_id
          : envelope.type === "call"
            ? envelope.data.session_id
            : envelope.type === "approval"
              ? envelope.data.session_id
              : envelope.type === "note"
                ? envelope.data.session_id
                : null;
      if (sessionId && sessionId !== client.sessionFilter) {
        continue;
      }
      if (
        envelope.type === "heartbeat" ||
        envelope.type === "meta"
      ) {
        // Team-only-ish; still send heartbeat to client for "system live" if needed
        if (envelope.type === "heartbeat" && client.sessionFilter) {
          continue;
        }
      }
    }
    try {
      client.send(payload);
    } catch {
      state.clients.delete(id);
    }
  }
}

function ensureUpstream() {
  const state = getState();
  if (state.stopUpstream) return;

  const adapter = resolveEventSourceAdapter();
  const onEvent: EventListener = (env) => fanOut(env);
  state.listeners.add(onEvent);
  state.stopUpstream = adapter.start(state.listeners);
}

export function registerSseClient(
  sessionFilter: string | null,
  send: (line: string) => void,
  close: () => void,
): () => void {
  ensureUpstream();
  const state = getState();
  const id = crypto.randomUUID();
  state.clients.set(id, { id, sessionFilter, send, close });

  return () => {
    state.clients.delete(id);
    if (state.clients.size === 0 && state.stopUpstream) {
      state.stopUpstream();
      state.stopUpstream = null;
      state.listeners.clear();
    }
  };
}

export function publish(envelope: StreamEnvelope) {
  ensureUpstream();
  fanOut(envelope);
}