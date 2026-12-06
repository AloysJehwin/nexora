import { connection } from "next/server";
import Link from "next/link";
import { agentSnapshot, loadDb } from "@/lib/view";
import { fmtHbar } from "@/lib/money";

export async function AgentPulse() {
  await connection();
  const db = await loadDb();
  const a = await agentSnapshot(db);
  const color = !a.configured.agent ? "bg-faint" : a.mode === "shutdown" ? "bg-bad" : a.mode === "conservative" ? "bg-held" : "bg-accent";
  return (
    <Link href="/books" className="flex items-center gap-2 text-xs text-muted hover:text-ink">
      <span className="relative flex h-2 w-2">
        {a.configured.agent && a.mode !== "shutdown" ? <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-50 ${color}`} /> : null}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${color}`} />
      </span>
      <span className="num">{a.account ?? "agent not configured"}</span>
      {a.runway ? <span className="num hidden sm:inline">· {fmtHbar(a.runway.balance, 1)}</span> : null}
      <span className="hidden md:inline">· {a.network} · {a.mode}</span>
    </Link>
  );
}
