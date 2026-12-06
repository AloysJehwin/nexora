import { after } from "next/server";
import { ZodError } from "zod";
import { processReport, submitReport } from "@/lib/agent/runs";

/**
 * Submit a test report for a run (screened applicants only). Verification, grading, the payout
 * decision and the payment run after the response; poll GET /api/reports/{id} for the outcome.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const report = await submitReport({ ...body, runId: id });
    after(async () => {
      await processReport(report.id);
    });
    return Response.json({ id: report.id, status: report.status, status_url: `/api/reports/${report.id}` }, { status: 202 });
  } catch (err) {
    const msg = err instanceof ZodError ? `${err.issues[0].path.join(".")}: ${err.issues[0].message}` : (err as Error).message;
    return Response.json({ error: msg }, { status: 400 });
  }
}
