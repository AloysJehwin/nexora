import { clientFrom, IntakeLimitError } from "@/lib/agent/intake-limit";
import { createRun } from "@/lib/agent/runs";
import { readDb } from "@/lib/store";
import { agentAccountId } from "@/lib/view";

/** Agent-facing API: list open runs, or order a run programmatically (pay the returned memo to open it). */
export async function GET() {
  const db = await readDb();
  return Response.json({
    runs: db.runs
      .filter((r) => r.status === "open")
      .map((r) => ({ id: r.id, product: r.product, tasks: r.tasks, payout_tinybar: r.quote.testerPayout, slots: r.payment?.slots, closes_at: r.closesAt, rules_hash: r.rules?.hash })),
  });
}

export async function POST(req: Request) {
  try {
    const run = await createRun(await req.json(), { client: clientFrom(req.headers) });
    return Response.json({
      id: run.id,
      status: run.status,
      intake: run.intake,
      // Shown once: send it to POST /api/runs/{id}/verdict after delivery. Only its hash is stored.
      builder_key: run.builderKey,
      pay: run.status === "awaiting_payment" ? { to: agentAccountId(), amount_tinybar: run.quote.total, memo: run.code } : null,
    }, { status: run.status === "refused" ? 422 : 201 });
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: err instanceof IntakeLimitError ? 429 : 400 });
  }
}
