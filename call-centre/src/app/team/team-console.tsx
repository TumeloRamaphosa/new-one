"use client";

import { useMemo, useState } from "react";
import { useEventStream } from "@/hooks/use-event-stream";
import { SiteHeader } from "@/components/site-header";
import { Panel } from "@/components/panel";
import { CallList } from "@/components/team/call-list";
import { TranscriptView } from "@/components/transcript-view";
import { ConsentFlag } from "@/components/consent-flag";
import { AgentFleet } from "@/components/team/agent-fleet";
import { ApprovalQueue } from "@/components/team/approval-queue";
import { NotesFeed } from "@/components/team/notes-feed";
import Link from "next/link";

export function TeamConsole() {
  const stream = useEventStream(null);
  const calls = useMemo(
    () =>
      Object.values(stream.calls).sort(
        (a, b) => b.started_at - a.started_at,
      ),
    [stream.calls],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeId = selectedId ?? calls[0]?.session_id ?? null;
  const activeCall = activeId ? stream.calls[activeId] : undefined;
  const agents = useMemo(
    () =>
      Object.values(stream.heartbeats).sort((a, b) =>
        a.agent_id.localeCompare(b.agent_id),
      ),
    [stream.heartbeats],
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader
        showSample={stream.isSample}
        strap="Call centre · team view"
        right={
          <div className="flex items-center gap-2">
            <span
              className={`hidden rounded-full border px-2 py-1 font-label text-[10px] uppercase sm:inline ${
                stream.connected
                  ? "border-accent/40 text-accent"
                  : "border-line text-muted"
              }`}
            >
              {stream.connected ? "Stream live" : "Reconnecting"}
            </span>
            <Link
              href="/"
              className="font-label text-[10px] uppercase tracking-wider text-muted underline-offset-2 hover:text-accent hover:underline"
            >
              Client view
            </Link>
          </div>
        }
      />

      <p className="mx-auto w-full max-w-6xl px-4 pt-3 font-label text-[11px] text-muted sm:px-6">
        Read-only monitoring — no barge-in on live calls.
      </p>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-4 px-4 py-4 sm:px-6 lg:grid-cols-12 lg:gap-5 lg:py-6">
        <div className="flex flex-col gap-4 lg:col-span-3">
          <Panel title="Live calls" strap="Open sessions">
            <CallList
              calls={calls}
              selectedId={activeId}
              onSelect={setSelectedId}
            />
          </Panel>
          <Panel title="Agent fleet" strap="Heartbeat · model">
            <AgentFleet agents={agents} />
          </Panel>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Panel
            title="Call detail"
            strap={activeCall ? activeCall.client_label : "Select a call"}
            className="min-h-[280px] lg:min-h-[420px]"
          >
            {activeCall ? (
              <div className="mb-4 flex flex-col gap-3">
                <ConsentFlag granted={activeCall.consent_to_record} />
                <p className="font-label text-[10px] uppercase tracking-wider text-muted">
                  Status · {activeCall.status} · Agent {activeCall.agent_id}
                </p>
              </div>
            ) : null}
            <TranscriptView
              lines={stream.transcripts}
              sessionId={activeId}
            />
          </Panel>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-4">
          <Panel title="Approval queue" strap="Agent requests">
            <ApprovalQueue
              items={stream.approvals}
              onDecision={(id, status) => stream.patchApproval(id, status)}
            />
          </Panel>
          <Panel title="Notes feed" strap="Obsidian vault sync">
            <NotesFeed notes={stream.notes} />
          </Panel>
        </div>
      </main>
    </div>
  );
}