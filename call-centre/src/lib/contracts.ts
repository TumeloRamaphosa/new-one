/** Core streaming contracts (stable across mock and OpenClaw adapters). */

export type Speaker = "agent" | "client";

export interface TranscriptEvent {
  session_id: string;
  speaker: Speaker;
  text: string;
  ts: number;
}

export type AgentStatus = "online" | "offline" | "degraded";

export interface AgentHeartbeat {
  agent_id: string;
  machine: string;
  status: AgentStatus;
  model: string;
  ts: number;
}

export type CallStatus = "ringing" | "active" | "wrap_up" | "ended";

export interface CallSession {
  session_id: string;
  client_label: string;
  status: CallStatus;
  consent_to_record: boolean;
  started_at: number;
  agent_id: string;
  is_sample: boolean;
}

export interface ApprovalItem {
  id: string;
  session_id: string;
  agent_id: string;
  summary: string;
  requested_at: number;
  local_status: "pending" | "approved" | "rejected";
  is_sample: boolean;
}

export interface CallNote {
  id: string;
  session_id: string;
  body: string;
  saved_at: number;
  vault_path: string;
  is_sample: boolean;
}

export type StreamEnvelope =
  | { type: "transcript"; data: TranscriptEvent }
  | { type: "heartbeat"; data: AgentHeartbeat }
  | { type: "call"; data: CallSession }
  | { type: "approval"; data: ApprovalItem }
  | { type: "note"; data: CallNote }
  | { type: "meta"; data: { message: string; is_sample: boolean } };

export function formatTs(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}