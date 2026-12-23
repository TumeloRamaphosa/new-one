import {
  mockClientSessionScript,
} from "@/lib/mock-source";
import type { CallSession, TranscriptEvent } from "@/lib/contracts";
import { publish } from "@/lib/stream-broker";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    session_id: string;
    mode: "call" | "chat";
    consent_to_record: boolean;
  };

  if (!body.session_id || !body.consent_to_record) {
    return NextResponse.json(
      { error: "consent_to_record required" },
      { status: 400 },
    );
  }

  const call: CallSession = {
    session_id: body.session_id,
    client_label: "You",
    status: "active",
    consent_to_record: true,
    started_at: Date.now(),
    agent_id: "openclaw-voice",
    is_sample: true,
  };

  publish({ type: "call", data: call });
  publish({
    type: "meta",
    data: {
      message: `Sample data — ${body.mode} session started`,
      is_sample: true,
    },
  });

  const script = mockClientSessionScript(body.session_id);
  script.forEach((line, i) => {
    setTimeout(() => {
      const event: TranscriptEvent = { ...line, ts: Date.now() };
      publish({ type: "transcript", data: event });
    }, 2_000 + i * 3_500);
  });

  return NextResponse.json({ ok: true, session_id: body.session_id });
}