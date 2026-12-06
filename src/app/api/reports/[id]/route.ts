import { readDb } from "@/lib/store";

/** Public status of one report (no report text). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const db = await readDb();
  const r = db.reports.find((x) => x.id === id);
  if (!r) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json({
    status: r.status,
    score: r.grade?.score,
    decision: r.decision,
    payout: r.payout,
    verification: r.verification,
  });
}
