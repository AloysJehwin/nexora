/**
 * Live testnet smoke test against the running app (pnpm dev). Internal only: every payment comes
 * from TEST_BUILDER, a team wallet listed in TEAM_ACCOUNTS, so none of it counts as outside revenue.
 *
 *   pnpm tsx scripts/smoke-test.ts
 *
 * Exercises: intake refusal (paid engagement), quote, escrow payment with memo, payment detection on
 * the Mirror Node, run opening with rules committed to HCS, applicant screening (a team wallet is
 * rejected), operator close, report delivery on HFS, refund of unused escrow, P&L on HCS.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { AccountId, Client, Hbar, TransferTransaction } from "@hiero-ledger/sdk";
import { parsePrivateKey } from "../src/lib/hedera/client";

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const NET = process.env.HEDERA_NETWORK ?? "testnet";
const hashscan = (kind: string, id: string) => `https://hashscan.io/${NET}/${kind}/${id}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function api<T = Record<string, unknown>>(path: string, init: RequestInit & { admin?: boolean } = {}): Promise<{ status: number; body: T }> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.admin) headers.authorization = `Bearer ${process.env.ADMIN_TOKEN}`;
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  return { status: res.status, body: (await res.json()) as T };
}

function check(ok: boolean, label: string, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
  if (!ok) process.exitCode = 1;
  return ok;
}

type RunStatus = {
  status: string;
  pay: { to: string; amount_tinybar: number; memo: string } | null;
  rules_hash: string | null;
  delivery: { file_id: string | null; sha256: string; hcs: { topicId: string; sequence: number } | null } | null;
  refund: { txId?: string; amount: number; to: string; status: string } | null;
};

async function main() {
  const builderId = process.env.TEST_BUILDER_ACCOUNT_ID;
  const builderKey = process.env.TEST_BUILDER_PRIVATE_KEY;
  const testerId = process.env.TEST_TESTER_ACCOUNT_ID;
  if (!builderId || !builderKey || !testerId) throw new Error("Run scripts/create-test-account.ts BUILDER 20 and TESTER 3 first.");

  // 1. Intake refuses paid engagement before any money moves.
  const refused = await api<{ status: string; intake: { reasonCode: string } }>("/api/runs", {
    method: "POST",
    body: JSON.stringify({
      productName: "Engagement farm (self-test)",
      productUrl: "https://example.com",
      description: "Internal self-test of the intake rules: this order should be refused.",
      targetKind: "none",
      tasks: ["Follow our account and retweet the launch post"],
      questions: ["Did you retweet it?"],
      testers: 2,
    }),
  });
  check(refused.status === 422 && refused.body.status === "refused", "intake refuses paid engagement", refused.body.intake?.reasonCode);

  // 2. A legitimate internal order gets a quote and payment instructions.
  const created = await api<{ id: string; status: string; pay: RunStatus["pay"] }>("/api/runs", {
    method: "POST",
    body: JSON.stringify({
      productName: "Nexora self-test (internal)",
      productUrl: "https://github.com/AloysJehwin/nexora",
      description: "Internal smoke test of Nexora's own flow on testnet, paid from a team wallet listed in TEAM_ACCOUNTS. Not customer revenue.",
      targetKind: "none",
      tasks: ["Open the Nexora board, join this run and describe the joining flow"],
      questions: ["What was unclear when joining the run?"],
      testers: 1,
    }),
  });
  if (!check(created.status === 201 && !!created.body.pay, "order accepted with payment instructions", created.body.id)) return;
  const runId = created.body.id;
  const pay = created.body.pay!;

  // 3. The builder pays the escrow with the run's memo code.
  const client = NET === "mainnet" ? Client.forMainnet() : Client.forTestnet();
  client.setOperator(AccountId.fromString(builderId), parsePrivateKey(builderKey));
  const tx = await new TransferTransaction()
    .addHbarTransfer(builderId, Hbar.fromTinybars(-pay.amount_tinybar))
    .addHbarTransfer(pay.to, Hbar.fromTinybars(pay.amount_tinybar))
    .setTransactionMemo(pay.memo)
    .execute(client);
  await tx.getReceipt(client);
  const escrowTx = tx.transactionId.toString();
  check(true, "escrow paid", `${Hbar.fromTinybars(pay.amount_tinybar).toString()} memo ${pay.memo} tx ${escrowTx}`);
  client.close();

  // 4. Nexora detects the payment on the Mirror Node and opens the run.
  let run: RunStatus | null = null;
  for (let i = 0; i < 18; i++) {
    await sleep(5000);
    await api("/api/agent/tick", { method: "POST", admin: true });
    run = (await api<RunStatus>(`/api/runs/${runId}`)).body;
    if (run.status === "open") break;
  }
  check(run?.status === "open", "payment detected, run opened", run?.rules_hash ? `rules sha256 ${run.rules_hash.slice(0, 16)}…` : run?.status);

  // 5. Screening rejects a team wallet funded by the agent.
  const applied = await api<{ screening: { status: string; reasonCode: string } }>(`/api/runs/${runId}/apply`, {
    method: "POST",
    body: JSON.stringify({ account: testerId, role: "tester" }),
  });
  check(applied.status === 422 && applied.body.screening?.status === "rejected", "screening rejects a team wallet", applied.body.screening?.reasonCode);

  // 6. The operator closes the run: report on HFS, unused escrow refunded, P&L on HCS.
  await api("/api/agent/close", { method: "POST", admin: true, body: JSON.stringify({ runId }) });
  run = (await api<RunStatus>(`/api/runs/${runId}`)).body;
  check(run.status === "closed", "run closed", run.status);
  check(!!run.delivery?.file_id, "report delivered on HFS", run.delivery?.file_id ?? "no file");
  check(run.refund?.status === "sent" && run.refund.to === builderId, "unused escrow refunded to the payer", run.refund?.txId);

  console.log("\nEvidence:");
  console.log(`  run page        ${BASE}/runs/${runId}`);
  console.log(`  escrow tx       ${hashscan("transaction", escrowTx)}`);
  if (run.refund?.txId) console.log(`  refund tx       ${hashscan("transaction", run.refund.txId)}`);
  if (run.delivery?.file_id) console.log(`  report file     ${hashscan("file", run.delivery.file_id)}`);
  for (const t of ["JOBS", "LEDGER", "DECISIONS"]) {
    const id = process.env[`NEXORA_TOPIC_${t}`];
    if (id) console.log(`  ${t.toLowerCase().padEnd(15)} ${hashscan("topic", id)}`);
  }
}

main().catch((err) => {
  console.error((err as Error).message);
  process.exit(1);
});
