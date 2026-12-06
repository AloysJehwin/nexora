import { ZodError } from "zod";
import { applyToRun } from "@/lib/agent/runs";

/**
 * Apply to test a run with a Hedera account (people or other agents). Screening runs on the Mirror
 * Node and the result is returned and published to HCS. Payouts only ever go to the screened account,
 * so applying with someone else's account cannot redirect money.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const app = await applyToRun({ ...body, runId: id });
    return Response.json(
      { id: app.id, account: app.account, role: app.role, screening: app.screening, hcs: app.hcs ?? null },
      { status: app.screening.status === "accepted" ? 201 : 422 },
    );
  } catch (err) {
    const msg = err instanceof ZodError ? `${err.issues[0].path.join(".")}: ${err.issues[0].message}` : (err as Error).message;
    return Response.json({ error: msg }, { status: 400 });
  }
}
