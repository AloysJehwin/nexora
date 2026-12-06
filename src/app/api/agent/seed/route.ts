import { env } from "@/lib/config";
import { readJsonDoc, remoteStore, seedRemoteDoc, storeReady } from "@/lib/store";

/**
 * One-time seed of the remote store (operator only): uploads the local db and Bloxchain
 * results when the app moves to Vercel. Each document is only written if it does not exist
 * yet, so once seeded this route cannot overwrite live state.
 */
export async function POST(req: Request) {
  const token = env().ADMIN_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (!remoteStore()) return Response.json({ error: "this deployment uses the local file store" }, { status: 400 });
  const body = (await req.json().catch(() => null)) as { db?: { runs?: unknown; agent?: unknown }; bloxchain?: { events?: unknown } } | null;
  if (!body?.db || !Array.isArray(body.db.runs) || typeof body.db.agent !== "object") {
    return Response.json({ error: "body.db must be a Nexora db document" }, { status: 400 });
  }
  const done: string[] = [];
  const skipped: string[] = [];
  if (await storeReady()) skipped.push("db");
  else {
    await seedRemoteDoc("db.json", JSON.stringify(body.db));
    done.push("db");
  }
  if (body.bloxchain && Array.isArray(body.bloxchain.events)) {
    if (await readJsonDoc("bloxchain.json")) skipped.push("bloxchain");
    else {
      await seedRemoteDoc("bloxchain.json", JSON.stringify(body.bloxchain));
      done.push("bloxchain");
    }
  }
  return Response.json({ ok: true, done, skipped });
}
