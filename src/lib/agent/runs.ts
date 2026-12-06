import { createHash } from "node:crypto";
import { z } from "zod";
import { agentConfigured, env, llmConfigured, topicsConfigured } from "../config";
import { agent, isAccountId, normalizeTxId } from "../hedera/client";
import { publishSafe } from "../hedera/hcs";
import { storeFile } from "../hedera/hfs";
import { getAccount, getTransaction, incomingTransfers, isoToTs, payerOf, tsToIso } from "../hedera/mirror";
import { scheduleTreasuryPayout, sendHbar } from "../hedera/transfer";
import { hbar, toHbar } from "../money";
import { mutate, newId, newPaymentCode, readDb } from "../store";
import type { Application, DbShape, Report, Role, Run, Tinybar } from "../types";
import { gradeReport, intakeReview, REVIEWER_RUBRIC, synthesizeReport, TESTER_RUBRIC } from "./grader";
import { recordLedger } from "./ledger";
import { decidePayout, refundTarget } from "./policy";
import { currentReportPrice, escrowRemaining, quoteFor, slotsFor } from "./pricing";
import { screenApplicant } from "./screening";
import { maxSimilarity } from "./similarity";
import { verifyUsage } from "./verify";

/* ================================================================== */
/* Inputs                                                              */
/* ================================================================== */

const lines = (max: number) =>
  z
    .array(z.string().trim().min(3).max(400))
    .min(1)
    .max(max);

export const CreateRunInput = z.object({
  productName: z.string().trim().min(2).max(80),
  productUrl: z.string().trim().url().max(300),
  description: z.string().trim().min(10).max(1500),
  targetKind: z.enum(["hedera-contract", "hedera-topic", "hedera-account", "none"]),
  targetId: z.string().trim().max(64).optional(),
  tasks: lines(8),
  questions: lines(6),
  testers: z.coerce.number().int().min(1).max(25),
  securityReview: z.boolean().default(false),
});
export type CreateRunInput = z.infer<typeof CreateRunInput>;

export const ApplyInput = z.object({
  runId: z.string(),
  account: z.string().trim(),
  role: z.enum(["tester", "reviewer"]).default("tester"),
  payoutRail: z.enum(["hedera", "base"]).default("hedera"),
  evmAddress: z
    .string()
    .trim()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional(),
});

export const SubmitInput = z.object({
  runId: z.string(),
  account: z.string().trim(),
  interactionTxId: z.string().trim().max(80).optional(),
  answers: z.array(z.object({ question: z.string(), answer: z.string().trim().max(3000) })).max(10),
  findings: z.string().trim().min(40).max(8000),
});

/* ================================================================== */
/* Helpers                                                             */
/* ================================================================== */

function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

async function notice(level: "info" | "warn" | "critical", message: string, extra: Record<string, unknown> = {}) {
  const hcs = await publishSafe("decisions", "agent.notice", { level, message, ...extra });
  await mutate((db) => {
    db.agent.notices.unshift({ ts: new Date().toISOString(), level, message, hcs });
    db.agent.notices = db.agent.notices.slice(0, 50);
  });
}

/** Off-Hedera inference is mirrored into the ledger so the P&L includes it. */
async function mirrorInference(runId: string | undefined, usd: number, receipt: string | undefined, note: string) {
  if (usd <= 0) return;
  const amount = Math.max(1, hbar(usd / env().HBAR_USD));
  await recordLedger([{ runId, kind: "cost", category: "inference", amount, usd, mirrored: true, note: `${note} receipt=${receipt ?? "-"}` }]);
}

/* ================================================================== */
/* 1. Quote + intake                                                    */
/* ================================================================== */

export async function createRun(raw: unknown): Promise<Run> {
  const input = CreateRunInput.parse(raw);
  if (input.targetKind !== "none" && !(input.targetId && isAccountId(input.targetId))) {
    throw new Error("Give the Hedera ID (0.0.x) of the contract, topic or account testers must interact with, or choose 'none'.");
  }
  const db = await readDb();
  if (db.agent.mode === "shutdown") throw new Error("Nexora has shut down gracefully and is not accepting new runs.");

  const quote = quoteFor(input.testers, input.securityReview, db.agent.priceMultiplier);
  const draft = {
    product: { name: input.productName, url: input.productUrl, description: input.description },
    tasks: input.tasks,
    questions: input.questions,
  };
  const intake = await intakeReview(draft);

  const run: Run = {
    id: newId("run"),
    code: newPaymentCode(),
    createdAt: new Date().toISOString(),
    status: intake.allowed ? "awaiting_payment" : "refused",
    product: draft.product,
    target: { kind: input.targetKind, id: input.targetKind === "none" ? undefined : input.targetId },
    tasks: input.tasks,
    questions: input.questions,
    testersWanted: input.testers,
    securityReview: input.securityReview,
    quote,
    intake: { allowed: intake.allowed, reasonCode: intake.reasonCode, notes: intake.notes, by: intake.by },
    adaptive: { screeningDepth: "standard", priceMultiplier: 1 },
  };
  await mutate((d) => {
    d.runs.unshift(run);
  });
  await mirrorInference(run.id, intake.costUsd, intake.receipt, `intake review ${run.id}`);
  await publishSafe("decisions", "run.intake", {
    run: run.id,
    allowed: intake.allowed,
    reason: intake.reasonCode,
    by: intake.by,
    quote_hbar: toHbar(quote.total),
  });
  return run;
}

/* ================================================================== */
/* 2. Escrow detection (memo-tagged HBAR payments via Mirror Node)       */
/* ================================================================== */

function rulesFor(run: Run, slots: number, review: boolean) {
  const e = env();
  return {
    service: "nexora",
    run: run.id,
    product: run.product,
    target: run.target,
    tasks: run.tasks,
    questions: run.questions,
    slots,
    security_review: review,
    price_per_accepted_report_hbar: toHbar(run.quote.pricePerReport),
    tester_payout_hbar: toHbar(run.quote.testerPayout),
    review_price_hbar: toHbar(run.quote.reviewPrice),
    reviewer_payout_hbar: toHbar(run.quote.reviewerPayout),
    min_score: e.MIN_REPORT_SCORE,
    rubric: (review ? [...TESTER_RUBRIC, ...REVIEWER_RUBRIC] : TESTER_RUBRIC).map((c) => c.name),
    acceptance: [
      run.target.kind === "none" ? "no on-chain check" : `successful tx from the tester's own account touching ${run.target.id} after the run opened`,
      `score >= ${e.MIN_REPORT_SCORE} on the rubric`,
      `not >= ${Math.round(e.DUPLICATE_SIMILARITY * 100)}% similar to another report`,
      "no machine_filler, off_topic or prompt_injection flag",
      "one payout per account; payee is the screened applicant",
    ],
    screening: [
      "account exists and was created before the run opened",
      "not funded by the builder, the agent or a team wallet",
      `at most ${e.CLUSTER_LIMIT} accepted applicants per funding parent`,
    ],
    adaptive: `if the rejection rate passes ${e.REJECTION_RATE_THRESHOLD * 100}% after 3 decisions, screening deepens and the price per accepted report rises by ${e.PRICE_STEP * 100}%`,
    refunds: "unused escrow returns to the paying account when the run closes",
    duration_hours: e.RUN_DURATION_HOURS,
  };
}

export async function scanPayments(): Promise<number> {
  if (!agentConfigured()) return 0;
  const { accountId } = agent();
  const me = accountId.toString();
  const db = await readDb();
  const awaiting = db.runs.filter((r) => r.status === "awaiting_payment");
  const oneHourAgo = new Date(Date.now() - 3600_000).toISOString();
  const since = [oneHourAgo, ...awaiting.map((r) => r.createdAt)].sort()[0];
  const transfers = await incomingTransfers(me, isoToTs(new Date(new Date(since).getTime() - 60_000).toISOString()));
  let handled = 0;

  for (const t of transfers.reverse()) {
    const txId = t.tx.transaction_id;
    const memo = t.memo.trim().toUpperCase();
    type Action =
      | { kind: "none" }
      | { kind: "seed" }
      | { kind: "fund"; run: Run }
      | { kind: "refund"; run: Run; reason: string };

    const action: Action = await mutate((d): Action => {
      if (d.agent.seenPaymentTxIds.includes(txId)) return { kind: "none" };
      if (memo === "NEXORA-SEED") {
        d.agent.seenPaymentTxIds.push(txId);
        return { kind: "seed" };
      }
      const run = d.runs.find((r) => r.code === memo);
      if (!run) return { kind: "none" }; // unrelated transfer; leave unseen so a later run code can't match it anyway
      d.agent.seenPaymentTxIds.push(txId);
      if (run.status !== "awaiting_payment") return { kind: "refund", run, reason: "duplicate_or_late_payment" };
      const { slots, review } = slotsFor(run, t.credit);
      if (slots < 1) return { kind: "refund", run, reason: "underpaid" };
      const openedAt = tsToIso(t.tx.consensus_timestamp);
      run.status = "open";
      run.openedAt = openedAt;
      run.closesAt = new Date(new Date(openedAt).getTime() + env().RUN_DURATION_HOURS * 3600_000).toISOString();
      run.payment = {
        txId,
        payer: t.payer,
        amount: t.credit,
        consensusAt: openedAt,
        slots,
        review,
        outside: !env().TEAM_ACCOUNTS.includes(t.payer),
      };
      const rules = rulesFor(run, slots, review);
      const json = canonical(rules);
      run.rules = { hash: sha256(json), json };
      return { kind: "fund", run: structuredClone(run) };
    });

    if (action.kind === "none") continue;
    handled++;
    if (action.kind === "seed") {
      await recordLedger([{ kind: "seed", category: "starting_capital", amount: t.credit, txId, counterparty: t.payer, note: "Labelled one-time seed capital" }]);
      await notice("info", `Seed capital of ${toHbar(t.credit)} HBAR received from ${t.payer}.`, { tx: txId });
      continue;
    }
    if (action.kind === "refund") {
      await recordLedger([{ runId: action.run.id, kind: "escrow_in", category: "escrow", amount: t.credit, txId, counterparty: t.payer, note: `payment for ${action.run.id} (${action.reason})` }]);
      await refundEscrow(action.run.id, t.payer, t.credit, action.reason);
      continue;
    }
    const run = action.run;
    await recordLedger([{ runId: run.id, kind: "escrow_in", category: "escrow", amount: t.credit, txId, counterparty: t.payer, note: `escrow for ${run.id}, ${run.payment!.slots} slots${run.payment!.review ? " + review" : ""}` }]);
    const hcs = await publishSafe("jobs", "run.opened", {
      run: run.id,
      payer: t.payer,
      escrow_tx: txId,
      rules_hash: run.rules!.hash,
      rules: JSON.parse(run.rules!.json),
    });
    if (hcs) {
      await mutate((d) => {
        const r = d.runs.find((x) => x.id === run.id);
        if (r?.rules) r.rules.hcs = hcs;
      });
    }
  }
  await mutate((d) => {
    d.agent.lastPaymentScanAt = new Date().toISOString();
  });
  return handled;
}

/**
 * Book a capital movement that is not customer business, after checking it on the Mirror Node:
 *  - "seed": HBAR that arrived without a run code (e.g. the testnet faucet) becomes starting capital,
 *    never revenue.
 *  - "internal": HBAR the agent sent to a TEAM_ACCOUNTS wallet (e.g. funding a test account) becomes
 *    overhead, so it lowers the margin instead of disappearing from the books.
 * The principal is booked here; the network fee is already counted from charged_tx_fee.
 */
export async function bookCapitalMovement(input: { kind: "seed" | "internal"; txId: string; note?: string }): Promise<void> {
  const txId = normalizeTxId(input.txId);
  const tx = await getTransaction(txId);
  if (!tx || tx.result !== "SUCCESS") throw new Error(`Transaction ${txId} not found or not successful.`);
  const me = agent().accountId.toString();
  const db = await readDb();
  if (db.ledger.some((l) => l.txId === txId && (l.kind === "seed" || l.kind === "overhead" || l.kind === "escrow_in"))) {
    throw new Error(`Transaction ${txId} is already booked.`);
  }
  const net = (tx.transfers ?? []).filter((x) => x.account === me).reduce((a, x) => a + x.amount, 0);
  if (input.kind === "seed") {
    if (net <= 0) throw new Error("Not an incoming transfer to the agent.");
    const from = payerOf(tx);
    if (from === me) throw new Error("The agent paid this transaction itself.");
    await mutate((d) => {
      if (!d.agent.seenPaymentTxIds.includes(txId)) d.agent.seenPaymentTxIds.push(txId);
    });
    await recordLedger([{ kind: "seed", category: "starting_capital", amount: net, txId, counterparty: from, note: input.note ?? "Starting capital" }]);
    return;
  }
  if (payerOf(tx) !== me) throw new Error("The agent did not send this transaction.");
  const team = new Set(env().TEAM_ACCOUNTS);
  const sent = (tx.transfers ?? []).filter((x) => x.amount > 0 && team.has(x.account));
  if (!sent.length) throw new Error("No credit to a TEAM_ACCOUNTS wallet in this transaction.");
  await recordLedger(
    sent.map((x) => ({ kind: "overhead" as const, category: "internal_testing", amount: x.amount, txId, counterparty: x.account, note: input.note ?? "Funding a team test account" })),
  );
}

async function refundEscrow(runId: string, to: string, amount: Tinybar, reason: string) {
  const db = await readDb();
  const run = db.runs.find((r) => r.id === runId);
  // Refunds only ever go back to the account that paid. Late/duplicate payments refund to their own payer.
  const allowedTo = run?.payment?.payer ?? to;
  if (to !== allowedTo && reason !== "duplicate_or_late_payment") {
    await publishSafe("decisions", "refund.blocked", { run: runId, to, reason: "refund_target_mismatch" });
    return;
  }
  try {
    const { txId } = await sendHbar(to, amount, `Nexora refund ${runId}`);
    await recordLedger([{ runId, kind: "refund", category: "escrow_refund", amount, txId, counterparty: to, note: `refund (${reason})` }]);
    await publishSafe("decisions", "refund.sent", { run: runId, to, hbar: toHbar(amount), reason, tx: txId });
    if (run && reason !== "duplicate_or_late_payment") {
      await mutate((d) => {
        const r = d.runs.find((x) => x.id === runId);
        if (r) r.refund = { txId, amount, to, status: "sent" };
      });
    }
  } catch (err) {
    await publishSafe("decisions", "refund.failed", { run: runId, to, reason, error: (err as Error).message.slice(0, 120) });
    await mutate((d) => {
      const r = d.runs.find((x) => x.id === runId);
      if (r) r.refund = { amount, to, status: "failed", error: (err as Error).message };
    });
  }
}

/* ================================================================== */
/* 3. Applications + screening                                          */
/* ================================================================== */

export async function applyToRun(raw: unknown): Promise<Application> {
  const input = ApplyInput.parse(raw);
  if (input.payoutRail === "base" && !input.evmAddress) throw new Error("An EVM address is required for Base payouts.");
  const db = await readDb();
  const run = db.runs.find((r) => r.id === input.runId);
  if (!run) throw new Error("Run not found.");
  const existing = db.applications.filter((a) => a.runId === run.id);
  const mine = existing.find((a) => a.account === input.account);
  if (mine) return mine;

  const screening = await screenApplicant({
    run,
    account: input.account,
    role: input.role as Role,
    existing,
    agentAccount: agentConfigured() ? agent().accountId.toString() : "",
  });
  const app: Application = {
    id: newId("app"),
    runId: run.id,
    account: input.account,
    role: input.role as Role,
    payoutRail: input.payoutRail,
    evmAddress: input.evmAddress,
    createdAt: new Date().toISOString(),
    screening,
  };
  const saved = await mutate((d) => {
    const dup = d.applications.find((a) => a.runId === run.id && a.account === input.account);
    if (dup) return dup;
    d.applications.push(app);
    return app;
  });
  if (saved !== app) return saved;
  const hcs = await publishSafe("decisions", "applicant.screened", {
    run: run.id,
    account: app.account,
    role: app.role,
    status: screening.status,
    reason: screening.reasonCode,
    funding_parent: screening.fundingParent,
  });
  if (hcs) {
    await mutate((d) => {
      const a = d.applications.find((x) => x.id === app.id);
      if (a) a.hcs = hcs;
    });
  }
  return { ...app, hcs: hcs ?? undefined };
}

/* ================================================================== */
/* 4. Report submission + processing                                    */
/* ================================================================== */

export async function submitReport(raw: unknown): Promise<Report> {
  const input = SubmitInput.parse(raw);
  return mutate((d) => {
    const run = d.runs.find((r) => r.id === input.runId);
    if (!run) throw new Error("Run not found.");
    if (run.status !== "open") throw new Error("This run is no longer accepting reports.");
    const app = d.applications.find((a) => a.runId === run.id && a.account === input.account);
    if (!app) throw new Error("Apply to this run first.");
    if (app.screening.status !== "accepted") throw new Error(`Your application was not accepted (${app.screening.reasonCode}).`);
    const prior = d.reports.find((r) => r.runId === run.id && r.account === input.account);
    if (prior) throw new Error("You have already submitted a report for this run.");
    const report: Report = {
      id: newId("rep"),
      runId: run.id,
      applicationId: app.id,
      account: app.account,
      role: app.role,
      submittedAt: new Date().toISOString(),
      interactionTxId: input.interactionTxId || undefined,
      answers: input.answers,
      findings: input.findings,
      status: "pending",
    };
    d.reports.push(report);
    return report;
  });
}

function reportText(r: Pick<Report, "answers" | "findings">): string {
  return [...r.answers.map((a) => a.answer), r.findings].join("\n");
}

export async function processReport(reportId: string): Promise<Report | null> {
  // Claim: only one worker may process a report.
  const claimed = await mutate((d) => {
    const r = d.reports.find((x) => x.id === reportId);
    if (!r || r.status !== "pending") return null;
    r.status = "processing";
    return structuredClone(r);
  });
  if (!claimed) return null;

  try {
    const snapshot = await readDb();
    const run = snapshot.runs.find((r) => r.id === claimed.runId)!;

    const verification = await verifyUsage(run, claimed.account, claimed.interactionTxId);
    const others = snapshot.reports
      .filter((r) => r.runId === run.id && r.id !== claimed.id && r.submittedAt <= claimed.submittedAt)
      .map((r) => ({ id: r.id, text: reportText(r) }));
    const sim = maxSimilarity(reportText(claimed), others);

    let grade: Report["grade"];
    let receipt: string | undefined;
    try {
      const g = await gradeReport(run, { ...claimed, verification });
      receipt = g.receipt;
      grade = { ...g };
      delete (grade as { receipt?: string }).receipt;
    } catch (err) {
      console.error("[grade] failed:", (err as Error).message);
    }
    if (grade) await mirrorInference(run.id, grade.costUsd, receipt, `grading ${claimed.id}`);

    // Decide with a fresh snapshot inside the lock so capacity/escrow checks can't race.
    const decided = await mutate((d) => {
      const r = d.reports.find((x) => x.id === reportId)!;
      const rn = d.runs.find((x) => x.id === r.runId)!;
      const app = d.applications.find((a) => a.id === r.applicationId)!;
      r.verification = verification;
      r.similarity = sim;
      r.grade = grade;
      const decision = decidePayout(d, rn, app, r);
      r.decision = { outcome: decision.outcome, reasonCode: decision.reasonCode, detail: decision.detail };
      r.status = decision.outcome === "accept" ? "accepted" : decision.outcome === "reject" ? "rejected" : "escalated";
      return { decision, run: structuredClone(rn), app: structuredClone(app), report: structuredClone(r) };
    });

    const { decision, app } = decided;
    let payoutTx: string | undefined;
    if (decision.outcome === "accept") payoutTx = await executePayout(decided.run, app, decided.report, decision.payout, decision.revenue, false);
    if (decision.outcome === "escalate") payoutTx = await escalatePayout(decided.run, app, decided.report, decision.payout, decision.revenue);

    const hcs = await publishSafe("decisions", "report.decided", {
      run: decided.run.id,
      report: reportId,
      account: claimed.account,
      role: claimed.role,
      outcome: decision.outcome,
      reason: decision.reasonCode,
      score: grade?.score,
      flags: grade?.flags,
      usage: verification.status,
      usage_tx: verification.txId,
      similarity: Number(sim.maxScore.toFixed(2)),
      payout_tx: payoutTx,
    });
    await mutate((d) => {
      const r = d.reports.find((x) => x.id === reportId);
      if (r?.decision && hcs) r.decision.hcs = hcs;
    });

    await adaptRun(decided.run.id);
    await maybeAutoClose(decided.run.id);
    return (await readDb()).reports.find((r) => r.id === reportId) ?? null;
  } catch (err) {
    console.error("[report] processing failed:", err);
    await mutate((d) => {
      const r = d.reports.find((x) => x.id === reportId);
      if (r && r.status === "processing") r.status = "pending"; // retry on next tick
    });
    return null;
  }
}

async function executePayout(run: Run, app: Application, report: Report, payout: Tinybar, revenue: Tinybar, operatorApproved: boolean): Promise<string | undefined> {
  const category = report.role === "reviewer" ? "reviewer_payout" : "tester_payout";
  const revenueCategory = report.role === "reviewer" ? "security_review" : "accepted_report";
  try {
    if (app.payoutRail === "base" && app.evmAddress) {
      const { payTesterEvm } = await import("../bloxchain/escrow");
      const usdc = Number((toHbar(payout) * env().HBAR_USD).toFixed(2));
      const res = await payTesterEvm(app.evmAddress as `0x${string}`, usdc);
      if (res.status !== "success") throw new Error(`Base payout reverted: ${res.txHash}`);
      await setPayout(report.id, { rail: "base", amount: payout, txId: res.txHash, explorerUrl: res.explorerUrl, status: "sent" });
      await recordLedger([
        { runId: run.id, kind: "revenue", category: revenueCategory, amount: revenue, counterparty: run.payment?.payer, note: `${report.id} accepted` },
        { runId: run.id, kind: "cost", category: `${category}_base`, amount: payout, txId: res.txHash, counterparty: app.evmAddress, note: `${report.id} paid ${usdc} USDC on Base Sepolia via Bloxchain` },
      ]);
      return res.txHash;
    }
    const memo = operatorApproved ? `Nexora ${run.id} payout (operator approved)` : `Nexora ${run.id} payout`;
    const { txId } = await sendHbar(app.account, payout, memo);
    await setPayout(report.id, { rail: "hedera", amount: payout, txId, status: "sent" });
    await recordLedger([
      { runId: run.id, kind: "revenue", category: revenueCategory, amount: revenue, counterparty: run.payment?.payer, note: `${report.id} accepted` },
      { runId: run.id, kind: "cost", category, amount: payout, txId, counterparty: app.account, note: `${report.id} payout` },
    ]);
    return txId;
  } catch (err) {
    await setPayout(report.id, { rail: app.payoutRail === "base" ? "base" : "hedera", amount: payout, status: "failed", error: (err as Error).message });
    await mutate((d) => {
      const r = d.reports.find((x) => x.id === report.id);
      if (r) {
        r.status = "escalated";
        r.decision = { outcome: "escalate", reasonCode: "payout_failed", detail: (err as Error).message.slice(0, 200) };
      }
    });
    return undefined;
  }
}

async function escalatePayout(run: Run, app: Application, report: Report, payout: Tinybar, revenue: Tinybar): Promise<string | undefined> {
  if (!env().NEXORA_TREASURY_ACCOUNT_ID) {
    await notice("warn", `Payout of ${toHbar(payout)} HBAR for ${report.id} is above the cap and waits for operator approval.`, { run: run.id, report: report.id });
    return undefined;
  }
  try {
    const { scheduleId, txId } = await scheduleTreasuryPayout(app.account, payout, `Nexora ${run.id} payout (needs co-sign)`);
    await setPayout(report.id, { rail: "hedera-scheduled", amount: payout, scheduleId, txId, status: "scheduled" });
    await recordLedger([
      { runId: run.id, kind: "revenue", category: report.role === "reviewer" ? "security_review" : "accepted_report", amount: revenue, counterparty: run.payment?.payer, note: `${report.id} accepted (scheduled payout)` },
      { runId: run.id, kind: "cost", category: report.role === "reviewer" ? "reviewer_payout" : "tester_payout", amount: payout, txId, counterparty: app.account, note: `${report.id} payout scheduled from treasury ${scheduleId}, awaiting human co-signature` },
    ]);
    await notice("info", `Scheduled ${toHbar(payout)} HBAR payout ${scheduleId} for human co-signature.`, { run: run.id, schedule: scheduleId });
    return txId;
  } catch (err) {
    await notice("warn", `Could not schedule escalated payout for ${report.id}: ${(err as Error).message}`);
    return undefined;
  }
}

async function setPayout(reportId: string, payout: NonNullable<Report["payout"]>) {
  await mutate((d) => {
    const r = d.reports.find((x) => x.id === reportId);
    if (r) r.payout = payout;
  });
}

/** Operator approval for a held (escalated) payout, when no treasury is configured. */
export async function approveHeldPayout(reportId: string): Promise<string | undefined> {
  const ctx = await mutate((d) => {
    const r = d.reports.find((x) => x.id === reportId);
    if (!r || r.status !== "escalated" || r.payout?.status === "sent" || r.payout?.status === "scheduled") return null;
    const run = d.runs.find((x) => x.id === r.runId)!;
    const app = d.applications.find((a) => a.id === r.applicationId)!;
    const payout = r.role === "reviewer" ? run.quote.reviewerPayout : run.quote.testerPayout;
    const revenue = r.role === "reviewer" ? run.quote.reviewPrice : currentReportPrice(run);
    if (escrowRemaining(d, run.id) < revenue) return null;
    r.status = "accepted";
    r.decision = { outcome: "accept", reasonCode: "operator_approved", detail: "Approved by the human operator after escalation." };
    return { run: structuredClone(run), app: structuredClone(app), report: structuredClone(r), payout, revenue };
  });
  if (!ctx) return undefined;
  const tx = await executePayout(ctx.run, ctx.app, ctx.report, ctx.payout, ctx.revenue, true);
  await publishSafe("decisions", "report.operator_approved", { run: ctx.run.id, report: reportId, payout_tx: tx });
  return tx;
}

/* ================================================================== */
/* 5. Adaptive behaviour                                                */
/* ================================================================== */

async function adaptRun(runId: string) {
  const e = env();
  const changed = await mutate((d) => {
    const run = d.runs.find((r) => r.id === runId);
    if (!run || run.adaptive.screeningDepth === "deep") return null;
    const decided = d.reports.filter((r) => r.runId === runId && (r.status === "accepted" || r.status === "rejected"));
    if (decided.length < 3) return null;
    const rate = decided.filter((r) => r.status === "rejected").length / decided.length;
    if (rate < e.REJECTION_RATE_THRESHOLD) return null;
    run.adaptive = { screeningDepth: "deep", priceMultiplier: Number((run.adaptive.priceMultiplier + e.PRICE_STEP).toFixed(2)) };
    return { rate, multiplier: run.adaptive.priceMultiplier };
  });
  if (changed) {
    await notice(
      "warn",
      `Run ${runId}: rejection rate ${(changed.rate * 100).toFixed(0)}% passed the threshold. Screening is now deep and the price per accepted report is ×${changed.multiplier}, as the committed rules allow.`,
      { run: runId },
    );
  }
}

export interface Runway {
  balance: Tinybar;
  liabilities: Tinybar;
  free: Tinybar;
  days: number;
}

export async function computeRunway(db: DbShape): Promise<Runway | null> {
  if (!agentConfigured()) return null;
  // The SDK's AccountBalanceQuery is retired; the Mirror Node balance lags consensus by a few seconds.
  const acct = await getAccount(agent().accountId.toString());
  if (!acct?.balance) return null;
  const balance = acct.balance.balance;
  let liabilities = 0;
  for (const run of db.runs) if (run.status === "open" || run.status === "closing") liabilities += Math.max(0, escrowRemaining(db, run.id));
  const free = balance - liabilities;
  const perDay = hbar(env().FIXED_COST_PER_DAY_HBAR);
  return { balance, liabilities, free, days: perDay > 0 ? free / perDay : Infinity };
}

async function adaptAgent() {
  const db = await readDb();
  if (db.agent.mode === "shutdown") return;
  const rw = await computeRunway(db);
  if (!rw) return;
  const e = env();
  const mode: DbShape["agent"]["mode"] = rw.days < e.RUNWAY_FLOOR_DAYS ? "shutdown" : rw.days < e.RUNWAY_WARN_DAYS ? "conservative" : "normal";
  if (mode === db.agent.mode) return;
  const multiplier = mode === "conservative" ? 1 + e.PRICE_STEP : 1;
  await mutate((d) => {
    d.agent.mode = mode;
    d.agent.priceMultiplier = multiplier;
  });
  if (mode === "shutdown") {
    await notice("critical", `Runway ${rw.days.toFixed(1)} days is below the ${e.RUNWAY_FLOOR_DAYS}-day floor. Nexora is shutting down gracefully: no new runs, all open escrow refunded.`, {
      free_hbar: toHbar(rw.free),
    });
    for (const run of db.runs.filter((r) => r.status === "open")) await closeRun(run.id, "shutdown");
  } else {
    await notice(mode === "conservative" ? "warn" : "info", `Runway is ${rw.days.toFixed(1)} days. Mode: ${mode}. New quotes are priced at ×${multiplier}.`, {
      free_hbar: toHbar(rw.free),
    });
  }
}

/* ================================================================== */
/* 6. Close: deliver report on HFS, refund unused escrow, post P&L       */
/* ================================================================== */

async function maybeAutoClose(runId: string) {
  const db = await readDb();
  const run = db.runs.find((r) => r.id === runId);
  if (!run || run.status !== "open" || !run.payment) return;
  const accepted = db.reports.filter((r) => r.runId === runId && r.status === "accepted");
  const testersDone = accepted.filter((r) => r.role === "tester").length >= run.payment.slots;
  const reviewDone = !run.payment.review || accepted.some((r) => r.role === "reviewer");
  if (testersDone && reviewDone) await closeRun(runId, "all_slots_filled");
}

export async function closeRun(runId: string, reason: string): Promise<void> {
  const run = await mutate((d) => {
    const r = d.runs.find((x) => x.id === runId);
    if (!r || r.status !== "open") return null;
    r.status = "closing";
    return structuredClone(r);
  });
  if (!run) return;

  const db = await readDb();
  const reports = db.reports.filter((r) => r.runId === runId);
  const accepted = reports.filter((r) => r.status === "accepted");
  const runLedger = db.ledger.filter((l) => l.runId === runId);
  const sum = (pred: (l: (typeof runLedger)[number]) => boolean) => runLedger.filter(pred).reduce((a, l) => a + l.amount, 0);
  const revenue = sum((l) => l.kind === "revenue");
  const payouts = sum((l) => l.kind === "cost" && !l.mirrored);
  const inference = sum((l) => l.kind === "cost" && Boolean(l.mirrored));

  const stats = {
    "Reports received": reports.length,
    "Reports accepted": accepted.length,
    "Reports rejected": reports.filter((r) => r.status === "rejected").length,
    "Applicants screened": db.applications.filter((a) => a.runId === runId).length,
    "Rules hash (HCS)": run.rules?.hash ?? "-",
    "Closed because": reason,
  };

  let markdown = "";
  try {
    const s = await synthesizeReport(run, accepted, stats);
    markdown = s.markdown;
    await mirrorInference(runId, s.costUsd, s.receipt, `final report ${runId}`);
  } catch (err) {
    markdown = `# Nexora test report: ${run.product.name}\n\nReport synthesis failed: ${(err as Error).message}\n`;
  }
  const hash = sha256(markdown);
  let fileId: string | undefined;
  if (agentConfigured()) {
    try {
      fileId = (await storeFile(markdown, `Nexora report ${runId}`)).fileId;
    } catch (err) {
      console.error("[hfs] store failed:", (err as Error).message);
    }
  }
  const deliveredHcs = await publishSafe("jobs", "run.delivered", { run: runId, file: fileId, report_sha256: hash, accepted: accepted.length, reason });

  const remaining = escrowRemaining(await readDb(), runId);
  const payer = refundTarget(run);
  if (remaining > 0 && payer) await refundEscrow(runId, payer, remaining, reason);

  await publishSafe("ledger", "run.pnl", {
    run: runId,
    escrow_hbar: toHbar(run.payment?.amount ?? 0),
    revenue_hbar: toHbar(revenue),
    payouts_hbar: toHbar(payouts),
    inference_hbar: toHbar(inference),
    refund_hbar: toHbar(Math.max(0, remaining)),
    margin_hbar: toHbar(revenue - payouts - inference),
    note: "network fees reconciled from Mirror Node",
  });

  await mutate((d) => {
    const r = d.runs.find((x) => x.id === runId);
    if (!r) return;
    r.status = "closed";
    r.closedAt = new Date().toISOString();
    r.delivery = { fileId, hash, hcs: deliveredHcs, markdown };
  });
}

/* ================================================================== */
/* 7. Worker tick                                                       */
/* ================================================================== */

let ticking = false;

/**
 * Mirror every Bloxchain on-chain event (Base Sepolia) into the HCS decisions topic, so one Hedera
 * audit log covers both chains. Each event is published once; its HcsRef is remembered.
 */
export async function syncBloxchainToHcs(): Promise<number> {
  if (!topicsConfigured()) return 0;
  const { readBloxchainResults } = await import("../bloxchain/escrow");
  const results = await readBloxchainResults();
  if (!results?.events?.length) return 0;
  const done = (await readDb()).agent.bloxchainPublished ?? {};
  let sent = 0;
  for (const ev of results.events) {
    if (done[ev.id]) continue;
    const hcs = await publishSafe("decisions", "bloxchain.event", {
      chain: results.network.chainId,
      account: results.account?.address,
      kind: ev.kind,
      actor: ev.actor,
      status: ev.status,
      outcome: ev.outcome,
      tx: ev.txHash,
      explorer: ev.explorerUrl,
      blox_tx: ev.bloxTxId,
      at: ev.at,
    });
    if (!hcs) break;
    await mutate((d) => {
      d.agent.bloxchainPublished = { ...(d.agent.bloxchainPublished ?? {}), [ev.id]: hcs };
    });
    sent++;
  }
  return sent;
}

export async function tick(): Promise<void> {
  if (ticking) return;
  ticking = true;
  try {
    await scanPayments().catch((e) => console.error("[tick] payments:", (e as Error).message));
    const db = await readDb();
    const stale = Date.now() - 5 * 60_000;
    for (const r of db.reports) {
      if (r.status === "pending") await processReport(r.id);
      else if (r.status === "processing" && new Date(r.submittedAt).getTime() < stale) {
        await mutate((d) => {
          const x = d.reports.find((y) => y.id === r.id);
          if (x?.status === "processing") x.status = "pending";
        });
      }
    }
    for (const run of db.runs) {
      if (run.status === "open" && run.closesAt && run.closesAt < new Date().toISOString()) await closeRun(run.id, "time_expired");
    }
    await adaptAgent().catch((e) => console.error("[tick] adapt:", (e as Error).message));
    await syncBloxchainToHcs().catch((e) => console.error("[tick] bloxchain sync:", (e as Error).message));
    await mutate((d) => {
      d.agent.lastTickAt = new Date().toISOString();
    });
  } finally {
    ticking = false;
  }
}

export function status() {
  return { agent: agentConfigured(), llm: llmConfigured() };
}
