import { env } from "@/lib/config";
import { tick } from "@/lib/agent/runs";

// A tick can take a while (Claude grading, AI tester passes, Hedera transactions).
export const maxDuration = 300;

/**
 * Scheduled agent tick for Vercel Cron (see vercel.json). Vercel sends
 * `Authorization: Bearer $CRON_SECRET`; anything else is refused. The tick holds a
 * cross-instance lease, so it never overlaps a tick started by a page load.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!env().WORKER_ENABLED) return Response.json({ ok: true, result: "disabled" });
  const result = await tick();
  return Response.json({ ok: true, result });
}
