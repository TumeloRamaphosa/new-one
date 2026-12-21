"use client";

import Link from "next/link";
import { useCallback, useId, useMemo, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { Panel } from "@/components/panel";
import { TranscriptView } from "@/components/transcript-view";
import { useEventStream } from "@/hooks/use-event-stream";
import type { CallSession } from "@/lib/contracts";

type Phase = "landing" | "consent" | "live";
type Mode = "call" | "chat";

export function ClientHome() {
  const baseId = useId().replace(/:/g, "");
  const [phase, setPhase] = useState<Phase>("landing");
  const [mode, setMode] = useState<Mode>("call");
  const [consent, setConsent] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [optedOut, setOptedOut] = useState(false);

  const stream = useEventStream(phase === "live" ? sessionId : null);

  const call = useMemo(() => {
    if (!sessionId) return undefined;
    return stream.calls[sessionId];
  }, [sessionId, stream.calls]);

  const startSession = useCallback(async () => {
    if (!consent) return;
    const id = `client-${baseId}-${Date.now()}`;
    setSessionId(id);
    setPhase("live");
    await fetch("/api/client-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: id,
        mode,
        consent_to_record: true,
      }),
    });
  }, [baseId, consent, mode]);

  const handleOptOut = () => {
    setOptedOut(true);
    setPhase("landing");
    setSessionId(null);
    setConsent(false);
  };

  if (optedOut) {
    return (
      <div className="flex min-h-dvh flex-col">
        <SiteHeader strap="Call centre · client" />
        <main className="mx-auto flex max-w-lg flex-1 flex-col justify-center px-4 py-12 text-center">
          <h1 className="font-headline text-2xl text-ink">You have opted out</h1>
          <p className="mt-3 text-sm text-muted">
            We will not start a recording or live session. You can return when
            you are ready.
          </p>
          <button
            type="button"
            className="mt-8 text-sm text-accent underline-offset-2 hover:underline"
            onClick={() => setOptedOut(false)}
          >
            Back to Studex
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader
        showSample={stream.isSample || phase === "live"}
        strap="Call centre · client"
        right={
          <Link
            href="/team"
            className="font-label text-[10px] uppercase tracking-wider text-muted underline-offset-2 hover:text-accent hover:underline"
          >
            Team view
          </Link>
        }
      />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 py-8 sm:max-w-xl sm:py-12">
        {phase === "landing" ? (
          <Landing
            onChoose={(m) => {
              setMode(m);
              setPhase("consent");
            }}
          />
        ) : null}

        {phase === "consent" ? (
          <ConsentStep
            mode={mode}
            consent={consent}
            onConsent={setConsent}
            onBack={() => setPhase("landing")}
            onStart={startSession}
            onOptOut={handleOptOut}
          />
        ) : null}

        {phase === "live" && sessionId ? (
          <LiveSession
            mode={mode}
            connected={stream.connected}
            call={call}
            sessionId={sessionId}
            transcripts={stream.transcripts}
            onOptOut={handleOptOut}
          />
        ) : null}
      </main>

      <footer className="border-t border-line px-4 py-4 text-center font-label text-[10px] text-muted">
        Studex processes personal information under POPIA. This v1 interface uses
        labelled sample traffic only.
      </footer>
    </div>
  );
}

function Landing({ onChoose }: { onChoose: (mode: Mode) => void }) {
  return (
    <section>
      <p className="font-label text-[10px] uppercase tracking-[0.2em] text-accent">
        24/7 agent desk
      </p>
      <h1 className="mt-2 font-headline text-3xl uppercase leading-tight text-ink sm:text-4xl">
        Talk to Studex
      </h1>
      <p className="mt-4 text-sm text-muted">
        Start a voice call or text chat with our AI call centre. A human team
        can monitor quality; they will not join your line without invitation.
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <ChoiceCard
          title="Call"
          detail="OpenClaw voice front desk"
          onClick={() => onChoose("call")}
        />
        <ChoiceCard
          title="Chat"
          detail="Same agents, text stream"
          onClick={() => onChoose("chat")}
        />
      </div>
      <Decor />
    </section>
  );
}

function ConsentStep({
  mode,
  consent,
  onConsent,
  onBack,
  onStart,
  onOptOut,
}: {
  mode: Mode;
  consent: boolean;
  onConsent: (v: boolean) => void;
  onBack: () => void;
  onStart: () => void;
  onOptOut: () => void;
}) {
  return (
    <section>
      <h2 className="font-headline text-xl uppercase text-ink">Before we start</h2>
      <div className="mt-4 rounded-2xl border border-line bg-panel p-4 text-sm text-muted">
        <p className="font-label text-[10px] uppercase tracking-wider text-accent">
          POPIA notice
        </p>
        <p className="mt-2 text-ink/90">
          Studex may process your contact details and conversation content to
          operate the call centre, improve agent routing, and meet legal
          obligations. Recordings are kept only when you opt in below.
        </p>
      </div>
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-panel-raised p-4">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => onConsent(e.target.checked)}
          className="mt-1 h-4 w-4 accent-accent"
        />
        <span className="text-sm">
          I consent to recording this {mode} for quality and training purposes.
        </span>
      </label>
      <div className="mt-6 flex flex-col gap-2">
        <button
          type="button"
          disabled={!consent}
          onClick={onStart}
          className="w-full rounded-full border border-accent bg-accent py-3 font-label text-xs uppercase tracking-widest text-accent-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          Start {mode}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="w-full py-2 font-label text-[11px] uppercase tracking-wider text-muted"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onOptOut}
          className="py-2 text-center text-xs text-muted underline-offset-2 hover:text-danger hover:underline"
        >
          Opt out of recording and data use
        </button>
      </div>
    </section>
  );
}

function LiveSession({
  mode,
  connected,
  call,
  sessionId,
  transcripts,
  onOptOut,
}: {
  mode: Mode;
  connected: boolean;
  call?: CallSession;
  sessionId: string;
  transcripts: ReturnType<typeof useEventStream>["transcripts"];
  onOptOut: () => void;
}) {
  const status = call?.status ?? "active";
  return (
    <section>
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="font-label text-[10px] uppercase tracking-[0.16em] text-accent">
            {mode} · {status}
          </p>
          <span
            className={`rounded-full border px-2 py-0.5 font-label text-[9px] uppercase ${
              connected
                ? "border-accent/40 text-accent"
                : "border-line text-muted"
            }`}
          >
            {connected ? "Connected" : "Linking"}
          </span>
        </div>
        <h2 className="mt-2 font-headline text-xl uppercase text-ink">
          Your conversation
        </h2>
      </div>
      <Panel title="Live transcript" strap="Your line only" className="mt-4 min-h-[320px]">
        <TranscriptView lines={transcripts} sessionId={sessionId} />
      </Panel>
      <button
        type="button"
        onClick={onOptOut}
        className="mt-4 w-full text-center text-xs text-muted underline-offset-2 hover:text-danger hover:underline"
      >
        End and opt out
      </button>
    </section>
  );
}

function ChoiceCard({
  title,
  detail,
  onClick,
}: {
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col gap-2 rounded-2xl border border-line bg-panel p-5 text-left transition hover:border-accent/50 hover:bg-panel-raised"
    >
      <span className="font-headline text-lg uppercase text-accent">{title}</span>
      <span className="text-xs text-muted">{detail}</span>
      <span className="mt-2 h-1 w-10 rounded-full bg-accent/40 transition group-hover:w-16 group-hover:bg-accent" />
    </button>
  );
}

function Decor() {
  return (
    <div className="mt-10 flex gap-2 opacity-40" aria-hidden>
      <span className="h-16 w-16 rounded-full border border-accent/30" />
      <span className="mt-6 h-10 flex-1 rounded-2xl border border-line" />
    </div>
  );
}
