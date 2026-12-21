"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AgentHeartbeat,
  ApprovalItem,
  CallNote,
  CallSession,
  StreamEnvelope,
  TranscriptEvent,
} from "@/lib/contracts";

export type StreamState = {
  connected: boolean;
  isSample: boolean;
  calls: Record<string, CallSession>;
  transcripts: TranscriptEvent[];
  heartbeats: Record<string, AgentHeartbeat>;
  approvals: ApprovalItem[];
  notes: CallNote[];
  metaMessage: string | null;
};

const initialState: StreamState = {
  connected: false,
  isSample: false,
  calls: {},
  transcripts: [],
  heartbeats: {},
  approvals: [],
  notes: [],
  metaMessage: null,
};

function reduceEnvelope(state: StreamState, envelope: StreamEnvelope): StreamState {
  switch (envelope.type) {
    case "transcript":
      return {
        ...state,
        transcripts: [...state.transcripts, envelope.data].slice(-500),
      };
    case "heartbeat":
      return {
        ...state,
        heartbeats: {
          ...state.heartbeats,
          [envelope.data.agent_id]: envelope.data,
        },
      };
    case "call":
      return {
        ...state,
        calls: { ...state.calls, [envelope.data.session_id]: envelope.data },
        isSample: state.isSample || envelope.data.is_sample,
      };
    case "approval": {
      const exists = state.approvals.some((a) => a.id === envelope.data.id);
      const approvals = exists
        ? state.approvals.map((a) =>
            a.id === envelope.data.id ? envelope.data : a,
          )
        : [...state.approvals, envelope.data];
      return {
        ...state,
        approvals,
        isSample: state.isSample || envelope.data.is_sample,
      };
    }
    case "note":
      return {
        ...state,
        notes: [envelope.data, ...state.notes].slice(0, 50),
        isSample: state.isSample || envelope.data.is_sample,
      };
    case "meta":
      return {
        ...state,
        metaMessage: envelope.data.message,
        isSample: state.isSample || envelope.data.is_sample,
      };
    default:
      return state;
  }
}

export function useEventStream(sessionId: string | null) {
  const [state, setState] = useState<StreamState>(initialState);
  const sessionRef = useRef(sessionId);
  sessionRef.current = sessionId;

  const patchApproval = useCallback((id: string, local_status: ApprovalItem["local_status"]) => {
    setState((s) => ({
      ...s,
      approvals: s.approvals.map((a) =>
        a.id === id ? { ...a, local_status } : a,
      ),
    }));
  }, []);

  useEffect(() => {
    setState(initialState);
    const params = new URLSearchParams();
    if (sessionId) params.set("session_id", sessionId);
    const url = `/api/stream${params.size ? `?${params}` : ""}`;
    const es = new EventSource(url);

    es.onopen = () => setState((s) => ({ ...s, connected: true }));
    es.onerror = () => setState((s) => ({ ...s, connected: false }));

    es.onmessage = (ev) => {
      try {
        const envelope = JSON.parse(ev.data) as StreamEnvelope;
        setState((s) => reduceEnvelope(s, envelope));
      } catch {
        /* ignore malformed */
      }
    };

    return () => {
      es.close();
    };
  }, [sessionId]);

  return { ...state, patchApproval };
}