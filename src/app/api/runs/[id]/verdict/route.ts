import { ZodError } from "zod";
import { recordVerdict } from "@/lib/agent/verdict";

/**
 * After delivery, the orderer answers "was it worth it?" with the builder_key returned when the
 * run was ordered: { builder_key, rating: 1-5, would_pay: "yes" | "cheaper" | "no", note? }.
 * Rating and answer are published to HCS; the note stays in the app.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const v = await recordVerdict({ runId: id, key: body.builder_key, rating: body.rating, wouldPay: body.would_pay, note: body.note });
    return Response.json({ rating: v.rating, would_pay: v.wouldPay, outside: v.outside, hcs: v.hcs ?? null }, { status: 201 });
  } catch (err) {
    const msg = err instanceof ZodError ? `${err.issues[0].path.join(".")}: ${err.issues[0].message}` : (err as Error).message;
    return Response.json({ error: msg }, { status: 400 });
  }
}
