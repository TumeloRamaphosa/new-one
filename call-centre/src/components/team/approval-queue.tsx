"use client";

import type { ApprovalItem } from "@/lib/contracts";
import { SampleBadge } from "../sample-badge";

export function ApprovalQueue({
  items,
  onDecision,
}: {
  items: ApprovalItem[];
  onDecision: (id: string, status: "approved" | "rejected") => void;
}) {
  if (items.length === 0) {
    return (
      <p className="text-xs text-muted">No pending approvals from agents.</p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li
          key={item.id}
          className="rounded-xl border border-line bg-panel-raised px-3 py-3"
        >
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="font-label text-[10px] uppercase tracking-wider text-accent">
              {item.agent_id}
            </span>
            {item.is_sample ? <SampleBadge className="!text-[9px]" /> : null}
            {item.local_status !== "pending" ? (
              <span className="font-label text-[10px] uppercase text-muted">
                {item.local_status}
              </span>
            ) : null}
          </div>
          <p className="text-sm text-ink">{item.summary}</p>
          {item.local_status === "pending" ? (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-full border border-accent bg-accent px-3 py-2 font-label text-[11px] uppercase tracking-wider text-accent-ink transition hover:bg-accent/90"
                onClick={() => onDecision(item.id, "approved")}
              >
                Approve
              </button>
              <button
                type="button"
                className="flex-1 rounded-full border border-line bg-transparent px-3 py-2 font-label text-[11px] uppercase tracking-wider text-ink transition hover:border-danger/50"
                onClick={() => onDecision(item.id, "rejected")}
              >
                Reject
              </button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}