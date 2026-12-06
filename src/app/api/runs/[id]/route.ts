import { readDb } from "@/lib/store";
import { agentAccountId } from "@/lib/view";

/** Public status of one run: what to pay, whether it is open, the committed rules hash and progress. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await readDb();
  const run = db.runs.find((r) => r.id === id);
  if (!run) return Response.json({ error: "not found" }, { status: 404 });
  const reports = db.reports.filter((r) => r.runId === id);
  return Response.json({
    id: run.id,
    status: run.status,
    product: run.product,
    target: run.target,
    tasks: run.tasks,
    questions: run.questions,
    intake: run.intake,
    quote: run.quote,
    pay: run.status === "awaiting_payment" ? { to: agentAccountId(), amount_tinybar: run.quote.total, memo: run.code } : null,
    slots: run.payment?.slots ?? null,
    opened_at: run.openedAt ?? null,
    closes_at: run.closesAt ?? null,
    rules_hash: run.rules?.hash ?? null,
    applicants: db.applications.filter((a) => a.runId === id).length,
    reports: { total: reports.length, accepted: reports.filter((r) => r.status === "accepted").length, rejected: reports.filter((r) => r.status === "rejected").length },
    delivery: run.delivery ? { file_id: run.delivery.fileId ?? null, sha256: run.delivery.hash, hcs: run.delivery.hcs ?? null } : null,
    refund: run.refund ?? null,
  });
}
