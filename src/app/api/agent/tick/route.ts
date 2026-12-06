import { env } from "@/lib/config";
import { tick } from "@/lib/agent/runs";

/** Manual trigger for the agent loop (operator only). */
export async function POST(req: Request) {
  const token = env().ADMIN_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  await tick();
  return Response.json({ ok: true });
}
