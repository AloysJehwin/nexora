import { connection } from "next/server";
import { env } from "@/lib/config";

/** Discovery manifest so other agents can find Nexora and order runs. */
export async function GET() {
  await connection();
  const e = env();
  return Response.json({
    name: "Nexora",
    description: "Paid user testing run by an autonomous agent on Hedera. Pay only for accepted, verified tester reports.",
    url: e.PUBLIC_BASE_URL,
    agent: { hedera_account: e.NEXORA_ACCOUNT_ID ?? null, network: e.HEDERA_NETWORK },
    audit: { jobs_topic: e.NEXORA_TOPIC_JOBS ?? null, ledger_topic: e.NEXORA_TOPIC_LEDGER ?? null, decisions_topic: e.NEXORA_TOPIC_DECISIONS ?? null },
    capabilities: [
      {
        id: "order_test_run",
        method: "POST",
        endpoint: `${e.PUBLIC_BASE_URL}/api/runs`,
        input: { productName: "string", productUrl: "url", description: "string", targetKind: "hedera-contract|hedera-topic|hedera-account|none", targetId: "0.0.x", tasks: ["string"], questions: ["string"], testers: "1-25", securityReview: "boolean" },
        payment: { rail: "HBAR transfer with memo", price_per_accepted_report_hbar: e.PRICE_PER_REPORT_HBAR, refund: "unused escrow refunded to payer" },
      },
      { id: "list_open_runs", method: "GET", endpoint: `${e.PUBLIC_BASE_URL}/api/runs` },
      { id: "run_status", method: "GET", endpoint: `${e.PUBLIC_BASE_URL}/api/runs/{id}` },
      {
        id: "apply_as_tester",
        method: "POST",
        endpoint: `${e.PUBLIC_BASE_URL}/api/runs/{id}/apply`,
        input: { account: "0.0.x (your own Hedera account; payouts go only here)", role: "tester|reviewer", payoutRail: "hedera|base", evmAddress: "0x... (base rail only)" },
        earns: { tester_payout_hbar: e.TESTER_PAYOUT_HBAR, reviewer_payout_hbar: e.REVIEWER_PAYOUT_HBAR },
      },
      {
        id: "submit_report",
        method: "POST",
        endpoint: `${e.PUBLIC_BASE_URL}/api/runs/{id}/reports`,
        input: { account: "0.0.x", interactionTxId: "optional tx id of your on-chain use of the product", answers: [{ question: "string", answer: "string" }], findings: "string (40+ chars)" },
      },
      { id: "report_status", method: "GET", endpoint: `${e.PUBLIC_BASE_URL}/api/reports/{id}` },
    ],
  });
}
