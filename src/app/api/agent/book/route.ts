import { ZodError, z } from "zod";
import { env } from "@/lib/config";
import { bookCapitalMovement } from "@/lib/agent/runs";

const Body = z.object({
  kind: z.enum(["seed", "internal"]),
  txId: z.string().trim().min(5).max(80),
  note: z.string().trim().max(200).optional(),
});

/** Book starting capital or team-wallet funding (operator only). Each is verified on the Mirror Node first. */
export async function POST(req: Request) {
  const token = env().ADMIN_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    await bookCapitalMovement(Body.parse(await req.json()));
    return Response.json({ ok: true });
  } catch (err) {
    const msg = err instanceof ZodError ? `${err.issues[0].path.join(".")}: ${err.issues[0].message}` : (err as Error).message;
    return Response.json({ error: msg }, { status: 400 });
  }
}
