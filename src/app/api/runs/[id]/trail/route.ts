import { readDb } from "@/lib/store";
import { workflowSnapshot } from "@/lib/workflow";

/** The live workflow of one run: stage overview, every background step, and where the money went. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const snap = workflowSnapshot(await readDb(), id);
  if (!snap) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(snap, { headers: { "cache-control": "no-store" } });
}
