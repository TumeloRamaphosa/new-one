import { registerSseClient } from "@/lib/stream-broker";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const session = searchParams.get("session_id");

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      const send = (line: string) => {
        controller.enqueue(encoder.encode(line));
      };

      const unregister = registerSseClient(session, send, () => {
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      });

      send(": connected\n\n");

      const keepAlive = setInterval(() => {
        try {
          send(": keepalive\n\n");
        } catch {
          clearInterval(keepAlive);
        }
      }, 25_000);

      request.signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        unregister();
        try {
          controller.close();
        } catch {
          /* noop */
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}