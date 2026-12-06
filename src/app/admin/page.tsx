import { connection } from "next/server";
import { Suspense } from "react";
import { loadDb } from "@/lib/view";
import { fmtHbar } from "@/lib/money";
import { AdminForms } from "./forms";

export const metadata = { title: "Operator — Nexora" };

export default function Admin() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Operator console</h1>
      <p className="max-w-2xl text-sm text-muted">
        The human-in-the-loop. Payouts above the hot-wallet cap wait here (or as a scheduled transaction for the 2-of-2 treasury).
        Every action requires the operator token and is logged to HCS.
      </p>
      <Suspense fallback={null}>
        <Held />
      </Suspense>
    </div>
  );
}

async function Held() {
  await connection();
  const db = await loadDb();
  const held = db.reports
    .filter((r) => r.status === "escalated")
    .map((r) => ({ id: r.id, runId: r.runId, account: r.account, role: r.role, reason: r.decision?.reasonCode ?? "", amount: fmtHbar(r.payout?.amount ?? 0) }));
  const open = db.runs.filter((r) => r.status === "open").map((r) => ({ id: r.id, name: r.product.name }));
  return <AdminForms held={held} open={open} />;
}
