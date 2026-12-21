"use client";

import type { AgentHeartbeat } from "@/lib/contracts";
import { formatTs } from "@/lib/contracts";

export function AgentFleet({ agents }: { agents: AgentHeartbeat[] }) {
  if (agents.length === 0) {
    return <p className="text-xs text-muted">Waiting for heartbeats…</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {agents.map((a) => (
        <li
          key={a.agent_id}
          className="flex flex-col gap-1 rounded-xl border border-line bg-panel-raised px-3 py-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-headline text-xs uppercase text-ink">
              {a.agent_id}
            </span>
            <StatusPill status={a.status} />
          </div>
          <p className="font-label text-[10px] text-muted">
            {a.machine} · {a.model}
          </p>
          <p className="font-label text-[10px] text-muted/80">
            Last heartbeat {formatTs(a.ts)}
          </p>
        </li>
      ))}
    </ul>
  );
}

function StatusPill({ status }: { status: AgentHeartbeat["status"] }) {
  const tone =
    status === "online"
      ? "bg-accent/20 text-accent border-accent/40"
      : status === "degraded"
        ? "border-danger/40 bg-danger/15 text-danger"
        : "border-line text-muted";
  return (
    <span
      className={`rounded-full border px-2 py-0.5 font-label text-[9px] uppercase tracking-wider ${tone}`}
    >
      {status}
    </span>
  );
}