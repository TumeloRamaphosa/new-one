"use client";

import type { CallSession } from "@/lib/contracts";
import { SampleBadge } from "../sample-badge";

const statusLabel: Record<CallSession["status"], string> = {
  ringing: "Ringing",
  active: "Live",
  wrap_up: "Wrap-up",
  ended: "Ended",
};

export function CallList({
  calls,
  selectedId,
  onSelect,
}: {
  calls: CallSession[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (calls.length === 0) {
    return <p className="text-xs text-muted">No active calls yet.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {calls.map((call) => {
        const active = call.session_id === selectedId;
        return (
          <li key={call.session_id}>
            <button
              type="button"
              onClick={() => onSelect(call.session_id)}
              className={`flex w-full flex-col gap-2 rounded-xl border px-3 py-3 text-left transition-colors ${
                active
                  ? "border-accent bg-accent/10"
                  : "border-line bg-panel-raised hover:border-accent/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline text-sm text-ink">
                  {call.client_label}
                </span>
                <span
                  className={`font-label text-[10px] uppercase tracking-wider ${
                    call.status === "active" ? "text-accent" : "text-muted"
                  }`}
                >
                  {statusLabel[call.status]}
                </span>
              </div>
              <ActiveMeta call={call} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveMeta({ call }: { call: CallSession }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {call.is_sample ? <SampleBadge className="!text-[9px]" /> : null}
      <span className="font-label text-[10px] text-muted">
        {call.agent_id} ·{" "}
        {call.consent_to_record ? "Recording OK" : "No record consent"}
      </span>
    </div>
  );
}