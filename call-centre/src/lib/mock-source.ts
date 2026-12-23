import type {
  AgentHeartbeat,
  ApprovalItem,
  CallNote,
  CallSession,
  StreamEnvelope,
  TranscriptEvent,
} from "./contracts";
import type { EventListener, EventSourceAdapter } from "./event-source-adapter";

const SAMPLE = true;

const AGENTS: Pick<AgentHeartbeat, "agent_id" | "machine" | "model">[] = [
  { agent_id: "openclaw-voice", machine: "edge-01", model: "voice-stack" },
  { agent_id: "hermes-dispatch", machine: "core-02", model: "hermes-router" },
  { agent_id: "hermes-fulfil", machine: "core-03", model: "task-runner" },
];

const CALLS: CallSession[] = [
  {
    session_id: "sample-session-a",
    client_label: "Client A",
    status: "active",
    consent_to_record: true,
    started_at: Date.now() - 120_000,
    agent_id: "openclaw-voice",
    is_sample: SAMPLE,
  },
  {
    session_id: "sample-session-b",
    client_label: "Client B",
    status: "ringing",
    consent_to_record: false,
    started_at: Date.now() - 15_000,
    agent_id: "openclaw-voice",
    is_sample: SAMPLE,
  },
];

const SCRIPT_A: Omit<TranscriptEvent, "ts">[] = [
  {
    session_id: "sample-session-a",
    speaker: "agent",
    text: "Studex call centre, you're speaking with our voice desk. How can we help today?",
  },
  {
    session_id: "sample-session-a",
    speaker: "client",
    text: "I need to check status on a dispatch request from yesterday.",
  },
  {
    session_id: "sample-session-a",
    speaker: "agent",
    text: "Understood. I'll ask Hermes to look that up — one moment.",
  },
  {
    session_id: "sample-session-a",
    speaker: "agent",
    text: "Hermes found the job: still queued for a specialist agent. I can escalate if you want.",
  },
  {
    session_id: "sample-session-a",
    speaker: "client",
    text: "Please escalate, but keep me on the line.",
  },
];

const SCRIPT_B: Omit<TranscriptEvent, "ts">[] = [
  {
    session_id: "sample-session-b",
    speaker: "agent",
    text: "Studex call centre — thanks for waiting.",
  },
];

function emit(listeners: Set<EventListener>, envelope: StreamEnvelope) {
  listeners.forEach((l) => {
    try {
      l(envelope);
    } catch {
      /* ignore subscriber errors */
    }
  });
}

export class MockEventSourceAdapter implements EventSourceAdapter {
  readonly name = "mock";

  start(listeners: Set<EventListener>): () => void {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const intervals: ReturnType<typeof setInterval>[] = [];

    emit(listeners, {
      type: "meta",
      data: { message: "Sample data — mock event stream", is_sample: true },
    });

    for (const call of CALLS) {
      emit(listeners, { type: "call", data: call });
    }

    const approval: ApprovalItem = {
      id: "sample-approval-1",
      session_id: "sample-session-a",
      agent_id: "hermes-dispatch",
      summary: "Escalate dispatch #1042 to specialist queue (client on line)",
      requested_at: Date.now(),
      local_status: "pending",
      is_sample: true,
    };
    timers.push(
      setTimeout(() => {
        emit(listeners, { type: "approval", data: approval });
      }, 8_000),
    );

    const note: CallNote = {
      id: "sample-note-1",
      session_id: "sample-session-a",
      body: "Client asked for escalation while staying on the call. Consent on file.",
      saved_at: Date.now(),
      vault_path: "calls/sample-session-a/2025-12-11-wrap.md",
      is_sample: true,
    };
    timers.push(
      setTimeout(() => {
        emit(listeners, { type: "note", data: note });
      }, 18_000),
    );

    let lineIndex = 0;
    const pushLine = () => {
      const script =
        lineIndex < SCRIPT_A.length
          ? SCRIPT_A[lineIndex]
          : lineIndex - SCRIPT_A.length < SCRIPT_B.length
            ? SCRIPT_B[lineIndex - SCRIPT_A.length]
            : null;
      if (!script) {
        lineIndex = 0;
        return;
      }
      const event: TranscriptEvent = { ...script, ts: Date.now() };
      emit(listeners, { type: "transcript", data: event });
      lineIndex += 1;
      if (lineIndex >= SCRIPT_A.length + SCRIPT_B.length) {
        timers.push(setTimeout(() => emitCallStatus(listeners, "sample-session-a", "wrap_up"), 2000));
      }
    };

    pushLine();
    const transcriptInterval = setInterval(pushLine, 4_500);
    intervals.push(transcriptInterval);

    const heartbeat = () => {
      const now = Date.now();
      for (const a of AGENTS) {
        const hb: AgentHeartbeat = {
          ...a,
          status: "online",
          ts: now,
        };
        emit(listeners, { type: "heartbeat", data: hb });
      }
    };
    heartbeat();
    intervals.push(setInterval(heartbeat, 5_000));

    return () => {
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
    };
  }
}

function emitCallStatus(
  listeners: Set<EventListener>,
  session_id: string,
  status: CallSession["status"],
) {
  const base = CALLS.find((c) => c.session_id === session_id);
  if (!base) return;
  emit(listeners, {
    type: "call",
    data: { ...base, status },
  });
}

/** Client-initiated demo session lines (still sample). */
export function mockClientSessionScript(sessionId: string): Omit<TranscriptEvent, "ts">[] {
  return [
    {
      session_id: sessionId,
      speaker: "agent",
      text: "You're connected to Studex. What would you like to handle today?",
    },
    {
      session_id: sessionId,
      speaker: "client",
      text: "Quick question about my open request.",
    },
    {
      session_id: sessionId,
      speaker: "agent",
      text: "I'll route that to the right agent and keep you updated here.",
    },
  ];
}