"use client";

import type { CallNote } from "@/lib/contracts";
import { formatTs } from "@/lib/contracts";
import { SampleBadge } from "../sample-badge";

export function NotesFeed({ notes }: { notes: CallNote[] }) {
  if (notes.length === 0) {
    return (
      <p className="text-xs text-muted">
        Notes saved to the Obsidian vault will appear here.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {notes.map((note) => (
        <li
          key={note.id}
          className="rounded-xl border border-dashed border-accent/30 bg-panel-raised px-3 py-3"
        >
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="font-label text-[10px] uppercase tracking-wider text-muted">
              Vault
            </span>
            {note.is_sample ? <SampleBadge className="!text-[9px]" /> : null}
          </div>
          <p className="text-sm text-ink">{note.body}</p>
          <p className="mt-2 font-label text-[10px] text-muted">
            {note.vault_path} · {formatTs(note.saved_at)}
          </p>
        </li>
      ))}
    </ul>
  );
}