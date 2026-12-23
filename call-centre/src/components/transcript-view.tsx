"use client";

import type { TranscriptEvent } from "@/lib/contracts";
import { formatTs } from "@/lib/contracts";
import { useEffect, useRef } from "react";

export function TranscriptView({
  lines,
  sessionId,
}: {
  lines: TranscriptEvent[];
  sessionId?: string | null;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const filtered = sessionId
    ? lines.filter((l) => l.session_id === sessionId)
  : lines;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [filtered.length]);

  if (filtered.length === 0) {
    return (
      <p className="font-label text-xs text-muted">
        Waiting for transcript lines…
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {filtered.map((line, i) => (
        <li
          key={`${line.ts}-${i}`}
          className={`flex flex-col gap-1 rounded-xl border px-3 py-2.5 ${
            line.speaker === "agent"
              ? "border-accent/25 bg-accent/5"
              : "border-line bg-panel-raised"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-label text-[10px] uppercase tracking-[0.14em] ${
                line.speaker === "agent" ? "text-accent" : "text-muted"
              }`}
            >
              {line.speaker === "agent" ? "Agent" : "Client"}
            </span>
            <time className="font-label text-[10px] text-muted">
              {formatTs(line.ts)}
            </time>
          </div>
          <p className="text-sm leading-relaxed text-ink">{line.text}</p>
        </li>
      ))}
      <div ref={endRef} />
    </ul>
  );
}