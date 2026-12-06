import { env } from "@/lib/config";
import { closeRun } from "@/lib/agent/runs";

/** Close a run now (operator only): deliver the report (receipt on HFS), refund unused escrow, post the P&L. */
export async function POST(req: Request) {
  const token = env().ADMIN_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { runId } = (await req.json().catch(() => ({}))) as { runId?: string };
  if (!runId) return Response.json({ error: "runId required" }, { status: 400 });
  await closeRun(runId, "operator_closed");
  return Response.json({ ok: true });
}
