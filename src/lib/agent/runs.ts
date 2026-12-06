import { createHash } from "node:crypto";
import { z } from "zod";
import { agentConfigured, env, llmConfigured, topicsConfigured } from "../config";
import { agent, isAccountId, normalizeTxId } from "../hedera/client";
import { publishSafe } from "../hedera/hcs";
import { storeFile } from "../hedera/hfs";
import { getAccount, getTransaction, incomingTransfers, isoToTs, payerOf, tsToIso } from "../hedera/mirror";
import { scheduleTreasuryPayout, sendHbar } from "../hedera/transfer";
import { hbar, toHbar } from "../money";
import { mutate, newId, newPaymentCode, readDb, remoteStore, storeReady } from "../store";
import type { Application, DbShape, Report, Role, Run, Tinybar } from "../types";
import { gradeReport, intakeReview, intakeRules, REVIEWER_RUBRIC, synthesizeReport, TESTER_RUBRIC } from "./grader";
import { recordLedger } from "./ledger";
import { hbarUsd } from "./fx";
import { decidePayout, refundTarget } from "./policy";
import { currentReportPrice, escrowRemaining, quoteFor, slotsFor } from "./pricing";
import { screenApplicant } from "./screening";
import { maxSimilarity } from "./similarity";
import { quoteLine, screenEvent, settleStage, step, trail } from "./trail";
import { verifyUsage } from "./verify";
import { AI_PERSONA_ORDER, AI_PERSONAS, cancelQueuedAiTests, startAiTests } from "./ai-testers";
import { reserveIntake } from "./intake-limit";
import { newBuilderKey } from "./verdict";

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
  testers: z.coerce.number().int().min(0).max(25),
  securityReview: z.boolean().default(false),
  aiTesters: z.coerce.number().int().min(0).max(3).default(0),
  closesOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
}).refine((v) => v.testers + v.aiTesters >= 1, { message: "Ask for at least one human or AI tester." });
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
export async function mirrorInference(runId: string | undefined, usd: number, receipt: string | undefined, note: string) {
  if (usd <= 0) return;
  const { rate, source } = await hbarUsd();
  const amount = Math.max(1, hbar(usd / rate));
  const fx = `rate=${rate.toFixed(4)}USD/HBAR(${source})`;
  await recordLedger([{ runId, kind: "cost", category: "inference", amount, usd, mirrored: true, note: `${note} receipt=${receipt ?? "-"} ${fx}` }]);
}

/** The inference cost of one Claude call, as a money chip on a workflow step. */
export async function inferenceMoney(usd: number) {
  if (usd <= 0) return undefined;
  const { rate } = await hbarUsd();
  return { amount: Math.max(1, hbar(usd / rate)), flow: "cost" as const, usd, label: "Claude inference" };
}

const errText = (err: unknown) => (err as Error).message.slice(0, 200);

/* ================================================================== */
/* 1. Quote + intake                                                    */
/* ================================================================== */

/**
 * `client` (the caller's address) applies the per-visitor order cap; omit it for trusted callers.
 * The returned `builderKey` is shown to the orderer once; only its hash is stored.
 */
export async function createRun(raw: unknown, opts: { client?: string } = {}): Promise<Run & { builderKey: string }> {
  const input = CreateRunInput.parse(raw);
  if (input.targetKind !== "none" && !(input.targetId && isAccountId(input.targetId))) {
    throw new Error("Give the Hedera ID (0.0.x) of the contract, topic or account testers must interact with, or choose 'none'.");
  }
  if (input.closesOn) {
    const today = new Date().toISOString().slice(0, 10);
    const days = Math.round((Date.parse(input.closesOn) - Date.parse(today)) / 86_400_000);
    if (!(days >= 1 && days <= 30)) throw new Error("Pick a closing day between tomorrow and 30 days from today.");
  }
  const db = await readDb();
  if (db.agent.mode === "shutdown") throw new Error("Nexora has shut down gracefully and is not accepting new runs.");
  reserveIntake(db.runs.map((r) => r.createdAt), opts.client);

  const quote = quoteFor(input.testers, input.securityReview, db.agent.priceMultiplier, input.aiTesters);
  const draft = {
    product: { name: input.productName, url: input.productUrl, description: input.description },
    tasks: input.tasks,
    questions: input.questions,
  };
  const runId = newId("run");
  await trail(runId, {
    stage: "order",
    title: `Order received: ${input.productName}`,
    detail: `${input.testers} human tester(s)${input.aiTesters ? `, ${input.aiTesters} AI tester(s)` : ""}${input.securityReview ? " and a security review" : ""}, ${input.tasks.length} task(s), ${input.questions.length} question(s)${input.closesOn ? `, closes ${input.closesOn}` : ""}. Proof of use: ${input.targetKind === "none" ? "report content only" : `${input.targetKind.replace("hedera-", "")} ${input.targetId}`}.`,
    via: ["builder"],
  });

  const ruled = intakeRules(draft);
  await trail(runId, {
    stage: "intake",
    status: ruled ? "failed" : "done",
    title: ruled ? `Policy rules refused the brief: ${ruled.reasonCode.replaceAll("_", " ")}` : "Policy rules passed: no circular revenue, no paid engagement",
    detail: ruled ? ruled.notes : "Deterministic checks run before any model sees the brief.",
    via: ["policy"],
  });
  let intake: Awaited<ReturnType<typeof intakeReview>>;
  if (ruled) intake = { ...ruled, costUsd: 0 };
  else {
    const review = llmConfigured()
      ? await step(runId, { stage: "intake", title: "Claude is reviewing the brief", detail: "Looks for harmful tasks, unclear work or a missing product. The brief is fenced as untrusted data.", via: ["claude"] })
      : null;
    try {
      intake = await intakeReview(draft);
    } catch (err) {
      await review?.fail({ title: "Claude could not review the brief", detail: errText(err) });
      throw err;
    }
    await review?.done({
      status: intake.allowed ? "done" : "failed",
      title: intake.allowed ? "Claude approved the brief" : `Claude refused the brief: ${intake.reasonCode.replaceAll("_", " ")}`,
      detail: intake.notes,
      money: await inferenceMoney(intake.costUsd),
    });
  }

  const builder = newBuilderKey();
  const run: Run = {
    id: runId,
    code: newPaymentCode(),
    createdAt: new Date().toISOString(),
    status: intake.allowed ? "awaiting_payment" : "refused",
    product: draft.product,
    target: { kind: input.targetKind, id: input.targetKind === "none" ? undefined : input.targetId },
    tasks: input.tasks,
    questions: input.questions,
    testersWanted: input.testers,
    securityReview: input.securityReview,
    closesOn: input.closesOn,
    quote,
    intake: { allowed: intake.allowed, reasonCode: intake.reasonCode, notes: intake.notes, by: intake.by },
    adaptive: { screeningDepth: "standard", priceMultiplier: 1 },
    builderKeyHash: builder.hash,
  };
  await mutate((d) => {
    d.runs.unshift(run);
  });
  await mirrorInference(run.id, intake.costUsd, intake.receipt, `intake review ${run.id}`);
  if (intake.allowed) {
    await trail(run.id, { stage: "quote", title: `Quote issued: ${toHbar(quote.total)} ℏ`, detail: quoteLine(run), via: ["agent"], money: { amount: quote.total, flow: "in", label: "escrow due" } });
  }
  const intakeHcs = await publishSafe("decisions", "run.intake", {
    run: run.id,
    allowed: intake.allowed,
    reason: intake.reasonCode,
    by: intake.by,
    quote_hbar: toHbar(quote.total),
  });
  await trail(run.id, {
    stage: "intake",
    status: intakeHcs ? "done" : "skipped",
    title: intakeHcs ? "Intake decision published to HCS" : "Intake decision not published (HCS unavailable)",
    detail: "Anyone can audit why an order was accepted or refused, and at what price.",
    via: ["hcs"],
    refs: { hcs: intakeHcs },
  });
  if (intake.allowed) {
    await step(run.id, {
      stage: "escrow",
      title: "Waiting for the escrow payment",
      detail: `Send ${toHbar(quote.total)} ℏ to ${agentConfigured() ? agent().accountId.toString() : "the agent account"} with memo ${run.code}. The agent watches the Mirror Node every ${Math.round(env().WORKER_INTERVAL_MS / 1000)} s.`,
      via: ["mirror"],
    });
  }
  return { ...run, builderKey: builder.key };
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
    ai_testers: (run.payment?.ai ?? 0) > 0 ? { passes: AI_PERSONA_ORDER.slice(0, run.payment?.ai ?? 0), reads_only: new URL(run.product.url).hostname, revenue: "recognized per delivered pass" } : undefined,
    closes_at: run.closesAt,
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
      const { slots, review, ai } = slotsFor(run, t.credit);
      if (slots < 1 && ai < 1) return { kind: "refund", run, reason: "underpaid" };
      const openedAt = tsToIso(t.tx.consensus_timestamp);
      run.status = "open";
      run.openedAt = openedAt;
      // Close at the end of the builder's chosen day (UTC); without one, after the default duration.
      const chosen = run.closesOn ? `${run.closesOn}T23:59:59.000Z` : null;
      const fallback = new Date(new Date(openedAt).getTime() + env().RUN_DURATION_HOURS * 3600_000).toISOString();
      run.closesAt = chosen && chosen > openedAt ? chosen : fallback;
      d.aiTests ??= [];
      for (const persona of AI_PERSONA_ORDER.slice(0, ai)) {
        d.aiTests.push({ id: newId("ait"), runId: run.id, persona, status: "queued", queuedAt: openedAt });
      }
      run.payment = {
        txId,
        payer: t.payer,
        amount: t.credit,
        consensusAt: openedAt,
        slots,
        review,
        ai,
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
      await trail(action.run.id, {
        stage: action.run.status === "awaiting_payment" ? "escrow" : "settle",
        status: "warn",
        title: `Payment of ${toHbar(t.credit)} ℏ from ${t.payer} ${action.reason === "underpaid" ? "is below one tester place" : "arrived after the run opened"}: refunding it`,
        detail: `Memo ${memo}. Money that cannot buy work goes straight back to the account that sent it.`,
        via: ["mirror", "policy"],
        refs: { txId, account: t.payer },
      });
      await recordLedger([{ runId: action.run.id, kind: "escrow_in", category: "escrow", amount: t.credit, txId, counterparty: t.payer, note: `payment for ${action.run.id} (${action.reason})` }]);
      await refundEscrow(action.run.id, t.payer, t.credit, action.reason);
      continue;
    }
    const run = action.run;
    const pay = run.payment!;
    await settleStage(run.id, "escrow", {
      title: `Escrow detected on the Mirror Node: ${toHbar(t.credit)} ℏ`,
      detail: `From ${t.payer} with memo ${run.code}. ${pay.outside ? "Outside payer: this becomes revenue as reports are accepted." : "Team wallet: an internal run, never counted as outside revenue."}`,
      via: ["mirror", "agent"],
      refs: { txId, account: t.payer },
    });
    const [escrowLine] = await recordLedger([{ runId: run.id, kind: "escrow_in", category: "escrow", amount: t.credit, txId, counterparty: t.payer, note: `escrow for ${run.id}, ${pay.slots} slots${pay.review ? " + review" : ""}${pay.ai ? ` + ${pay.ai} AI` : ""}` }]);
    await trail(run.id, {
      stage: "escrow",
      title: "Escrow booked as a liability, not revenue",
      detail: `${pay.slots} tester place(s)${pay.review ? " and a security review" : ""}${pay.ai ? `, ${pay.ai} AI tester pass(es)` : ""} funded. Revenue is recognized one delivered report at a time; whatever is left is refunded at close.`,
      via: ["agent", "hcs"],
      refs: { hcs: escrowLine?.hcs },
      money: { amount: t.credit, flow: "in", label: "escrow held" },
    });
    await trail(run.id, {
      stage: "commit",
      title: "Rules hashed",
      detail: `Tasks, rubric, minimum score ${env().MIN_REPORT_SCORE}, screening, adaptive pricing and refund rules are frozen in sha256 ${run.rules!.hash.slice(0, 16)}…`,
      via: ["agent"],
      refs: { hash: run.rules!.hash },
    });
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
    await trail(run.id, {
      stage: "commit",
      status: hcs ? "done" : "failed",
      title: hcs ? "Rules committed to HCS before recruiting" : "Could not publish the rules to HCS",
      detail: hcs ? "Testers and the builder can check that grading follows exactly these rules; they cannot change after this point." : undefined,
      via: ["hcs"],
      refs: { hcs, hash: run.rules!.hash },
    });
    await step(run.id, {
      stage: "recruit",
      title: "Recruiting testers on the board",
      detail: `${pay.slots} paid place(s), closes ${new Date(run.closesAt!).toUTCString()}. Applicants are screened on the Mirror Node as they apply.`,
      via: ["agent"],
    });
    if (pay.ai) {
      await trail(run.id, {
        stage: "test",
        title: `${pay.ai} AI tester(s) queued`,
        detail: `${AI_PERSONA_ORDER.slice(0, pay.ai).map((p) => AI_PERSONAS[p].label).join(", ")}. They start right away and read only ${new URL(run.product.url).hostname}.`,
        via: ["agent"],
      });
      // On serverless the tick itself starts and awaits them (a detached promise would be frozen).
      if (!process.env.VERCEL) void startAiTests();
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
    const blocked = await publishSafe("decisions", "refund.blocked", { run: runId, to, reason: "refund_target_mismatch" });
    await trail(runId, { stage: "settle", status: "failed", title: `Refund to ${to} blocked`, detail: "Refunds may only go to the account that paid the escrow.", via: ["policy", "hcs"], refs: { hcs: blocked } });
    return;
  }
  const sending = await step(runId, { stage: "settle", title: `Refunding ${toHbar(amount)} ℏ to ${to}`, detail: `Reason: ${reason.replaceAll("_", " ")}. Refunds only ever go back to the paying account.`, via: ["hedera"] });
  try {
    const { txId } = await sendHbar(to, amount, `Nexora refund ${runId}`);
    await recordLedger([{ runId, kind: "refund", category: "escrow_refund", amount, txId, counterparty: to, note: `refund (${reason})` }]);
    const sentHcs = await publishSafe("decisions", "refund.sent", { run: runId, to, hbar: toHbar(amount), reason, tx: txId });
    await sending.done({ title: `Refunded ${toHbar(amount)} ℏ to ${to}`, via: ["hedera", "hcs"], refs: { txId, account: to, hcs: sentHcs }, money: { amount, flow: "refund", label: "unused escrow" } });
    if (run && reason !== "duplicate_or_late_payment") {
      await mutate((d) => {
        const r = d.runs.find((x) => x.id === runId);
        if (r) r.refund = { txId, amount, to, status: "sent" };
      });
    }
  } catch (err) {
    await sending.fail({ title: `Refund to ${to} failed`, detail: errText(err) });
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

  const screeningStep = await step(run.id, {
    stage: "recruit",
    subject: input.account,
    title: `Screening applicant ${input.account}`,
    detail: "Checking on the Mirror Node how old the account is, who first funded it and whether it clusters with other applicants.",
    via: ["mirror", "policy"],
  });
  let screening: Awaited<ReturnType<typeof screenApplicant>>;
  try {
    screening = await screenApplicant({
      run,
      account: input.account,
      role: input.role as Role,
      existing,
      agentAccount: agentConfigured() ? agent().accountId.toString() : "",
    });
  } catch (err) {
    await screeningStep.fail({ title: `Could not screen ${input.account}`, detail: errText(err) });
    throw err;
  }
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
  if (saved !== app) {
    await screeningStep.done({ status: "skipped", title: `${input.account} had already applied` });
    return saved;
  }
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
  const screened = screenEvent({ ...app, hcs });
  await screeningStep.done({ status: screened.status, title: screened.title, detail: screened.detail, via: screened.via, refs: screened.refs });
  return { ...app, hcs: hcs ?? undefined };
}

/* ================================================================== */
/* 4. Report submission + processing                                    */
/* ================================================================== */

export async function submitReport(raw: unknown): Promise<Report> {
  const input = SubmitInput.parse(raw);
  const report = await mutate((d) => {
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
  await trail(report.runId, {
    stage: "test",
    subject: report.account,
    title: `Report received from ${report.account}`,
    detail: `${report.role}, ${report.answers.length} answer(s), ${report.findings.split(/\s+/).filter(Boolean).length} words of findings${report.interactionTxId ? `, claims transaction ${report.interactionTxId}` : ""}. Queued for verification and grading.`,
    via: ["tester"],
  });
  return report;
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

    const who = claimed.account;
    const checking = await step(run.id, {
      stage: "test",
      subject: who,
      title: `Checking on-chain usage for ${who}`,
      detail: run.target.kind === "none" ? "This run has no on-chain step." : `Looking on the Mirror Node for a successful transaction from ${who} touching ${run.target.id} after the run opened. Report text is never trusted for this.`,
      via: ["mirror"],
    });
    const verification = await verifyUsage(run, claimed.account, claimed.interactionTxId);
    await checking.done({
      status: verification.status === "verified" || verification.status === "skipped" ? "done" : "warn",
      title: `On-chain usage ${verification.status === "verified" ? "verified" : verification.status === "skipped" ? "not required" : verification.status.replaceAll("_", " ")}`,
      detail: verification.detail,
      refs: { txId: verification.txId },
    });

    const others = snapshot.reports
      .filter((r) => r.runId === run.id && r.id !== claimed.id && r.submittedAt <= claimed.submittedAt)
      .map((r) => ({ id: r.id, text: reportText(r) }));
    const sim = maxSimilarity(reportText(claimed), others);
    const dupLimit = env().DUPLICATE_SIMILARITY;
    await trail(run.id, {
      stage: "test",
      subject: who,
      status: sim.maxScore >= dupLimit ? "warn" : "done",
      title: `Duplicate check: ${Math.round(sim.maxScore * 100)}% similar at most`,
      detail: others.length ? `Compared with ${others.length} earlier report(s); the limit is ${Math.round(dupLimit * 100)}%.` : "First report on this run.",
      via: ["policy"],
    });

    const rubric = claimed.role === "reviewer" ? REVIEWER_RUBRIC : TESTER_RUBRIC;
    const grading = await step(run.id, {
      stage: "test",
      subject: who,
      title: llmConfigured() ? `Claude is grading the report from ${who}` : `Grading the report from ${who} with the offline heuristic`,
      detail: `Rubric: ${rubric.map((c) => c.name.replaceAll("_", " ")).join(", ")}. The report is fenced as untrusted data; Claude only proposes a score and code decides payment.`,
      via: [llmConfigured() ? "claude" : "policy"],
    });
    let grade: Report["grade"];
    let receipt: string | undefined;
    try {
      const g = await gradeReport(run, { ...claimed, verification });
      receipt = g.receipt;
      grade = { ...g };
      delete (grade as { receipt?: string }).receipt;
      await grading.done({
        status: grade.flags.length ? "warn" : "done",
        title: `Graded ${grade.score}/100${grade.flags.length ? `, flagged ${grade.flags.join(", ").replaceAll("_", " ")}` : ""}`,
        detail: `${grade.summary}${grade.bugs.length ? ` ${grade.bugs.length} bug(s) extracted.` : ""}`,
        money: await inferenceMoney(grade.costUsd),
      });
    } catch (err) {
      console.error("[grade] failed:", (err as Error).message);
      await grading.fail({ title: "Grading failed", detail: errText(err) });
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
    await trail(run.id, {
      stage: "test",
      subject: who,
      status: decision.outcome === "accept" ? "done" : decision.outcome === "reject" ? "warn" : "active",
      title: `Policy decision: ${decision.outcome === "accept" ? "accept and pay" : decision.outcome === "reject" ? "reject, no payment" : "escalate to a human"} (${decision.reasonCode.replaceAll("_", " ")})`,
      detail: `${decision.detail}${decision.outcome === "reject" ? " The builder is not charged for rejected reports." : ""}`,
      via: ["policy"],
    });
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
    await trail(run.id, { stage: "test", subject: who, status: hcs ? "done" : "skipped", title: hcs ? "Decision published to HCS" : "Decision not published (HCS unavailable)", detail: "Score, flags, usage proof, similarity and payout transaction, so the tester can see why.", via: ["hcs"], refs: { hcs } });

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
  const base = app.payoutRail === "base" && Boolean(app.evmAddress);
  const usdc = Number((toHbar(payout) * (await hbarUsd()).rate).toFixed(2));
  const paying = await step(run.id, {
    stage: "pay",
    subject: app.account,
    title: base ? `Paying ${usdc} USDC to ${app.evmAddress} from the Bloxchain governed Account` : `Paying ${toHbar(payout)} ℏ to ${app.account} on Hedera`,
    detail: base
      ? "On Base Sepolia. The Account only lets the agent call transfer() on USDC; anything else is refused on-chain."
      : `From the agent's own account${operatorApproved ? ", approved by the operator" : ""}. The payee is the screened applicant, never an address from the report.`,
    via: [base ? "bloxchain" : "hedera"],
  });
  const recognize = async (lines: Parameters<typeof recordLedger>[0], txId: string) => {
    const [rev] = await recordLedger(lines);
    await trail(run.id, {
      stage: "pay",
      subject: app.account,
      title: `Revenue recognized: ${toHbar(revenue)} ℏ, of which ${toHbar(revenue - payout)} ℏ is Nexora's margin`,
      detail: `${toHbar(revenue)} ℏ moves from escrow to revenue; ${toHbar(payout)} ℏ was paid out (tx ${txId.slice(0, 18)}…). Inference and network fees come out of the margin.`,
      via: ["agent", "hcs"],
      refs: { hcs: rev?.hcs },
      money: { amount: revenue - payout, flow: "revenue", label: "gross margin" },
    });
  };
  try {
    if (base) {
      const { payTesterEvm } = await import("../bloxchain/escrow");
      const res = await payTesterEvm(app.evmAddress as `0x${string}`, usdc);
      if (res.status !== "success") throw new Error(`Base payout reverted: ${res.txHash}`);
      await setPayout(report.id, { rail: "base", amount: payout, txId: res.txHash, explorerUrl: res.explorerUrl, status: "sent" });
      await paying.done({ title: `Paid ${usdc} USDC on Base from the Bloxchain Account`, refs: { txId: res.txHash, url: res.explorerUrl, account: app.evmAddress }, money: { amount: payout, flow: "out", label: "tester payout" } });
      await recognize(
        [
          { runId: run.id, kind: "revenue", category: revenueCategory, amount: revenue, counterparty: run.payment?.payer, note: `${report.id} accepted` },
          { runId: run.id, kind: "cost", category: `${category}_base`, amount: payout, txId: res.txHash, counterparty: app.evmAddress, note: `${report.id} paid ${usdc} USDC on Base Sepolia via Bloxchain` },
        ],
        res.txHash,
      );
      return res.txHash;
    }
    const memo = operatorApproved ? `Nexora ${run.id} payout (operator approved)` : `Nexora ${run.id} payout`;
    const { txId } = await sendHbar(app.account, payout, memo);
    await setPayout(report.id, { rail: "hedera", amount: payout, txId, status: "sent" });
    await paying.done({ title: `Paid ${toHbar(payout)} ℏ to ${app.account}`, refs: { txId, account: app.account }, money: { amount: payout, flow: "out", label: "tester payout" } });
    await recognize(
      [
        { runId: run.id, kind: "revenue", category: revenueCategory, amount: revenue, counterparty: run.payment?.payer, note: `${report.id} accepted` },
        { runId: run.id, kind: "cost", category, amount: payout, txId, counterparty: app.account, note: `${report.id} payout` },
      ],
      txId,
    );
    return txId;
  } catch (err) {
    await paying.fail({ title: "Payout failed, escalated to the operator", detail: errText(err) });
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
    await trail(run.id, { stage: "pay", subject: app.account, status: "active", title: `Payout of ${toHbar(payout)} ℏ held for operator approval`, detail: `Above the ${env().PAYOUT_CAP_HBAR} ℏ hot-wallet cap. A human must approve it.`, via: ["policy", "operator"] });
    return undefined;
  }
  try {
    const { scheduleId, txId } = await scheduleTreasuryPayout(app.account, payout, `Nexora ${run.id} payout (needs co-sign)`);
    await trail(run.id, { stage: "pay", subject: app.account, status: "active", title: `Payout of ${toHbar(payout)} ℏ scheduled for human co-signature`, detail: `Hedera scheduled transaction ${scheduleId} from the 2-of-2 treasury. It executes once the human key signs.`, via: ["hedera", "operator"], refs: { txId } });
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
  await trail(ctx.run.id, { stage: "pay", subject: ctx.app.account, title: "Operator approved the held payout", via: ["operator"] });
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
    await trail(runId, {
      stage: "test",
      status: "warn",
      title: `Adaptive rule fired: ${(changed.rate * 100).toFixed(0)}% of reports rejected`,
      detail: `Screening is now deep (accounts must be a day old, one applicant per funding parent) and the price per accepted report is ×${changed.multiplier}, as the committed rules allow.`,
      via: ["policy", "hcs"],
    });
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

export async function maybeAutoClose(runId: string) {
  const db = await readDb();
  const run = db.runs.find((r) => r.id === runId);
  if (!run || run.status !== "open" || !run.payment) return;
  const accepted = db.reports.filter((r) => r.runId === runId && r.status === "accepted");
  const testersDone = accepted.filter((r) => r.role === "tester").length >= run.payment.slots;
  const reviewDone = !run.payment.review || accepted.some((r) => r.role === "reviewer");
  const aiDone = (db.aiTests ?? []).filter((t) => t.runId === runId).every((t) => t.status !== "queued" && t.status !== "running");
  if (testersDone && reviewDone && aiDone) await closeRun(runId, "all_slots_filled");
}

export async function closeRun(runId: string, reason: string): Promise<void> {
  const run = await mutate((d) => {
    const r = d.runs.find((x) => x.id === runId);
    if (!r || r.status !== "open") return null;
    r.status = "closing";
    return structuredClone(r);
  });
  if (!run) return;
  await cancelQueuedAiTests(runId);

  const db = await readDb();
  const reports = db.reports.filter((r) => r.runId === runId);
  const accepted = reports.filter((r) => r.status === "accepted");
  const aiDone = (db.aiTests ?? []).filter((t) => t.runId === runId && t.status === "done");
  const runLedger = db.ledger.filter((l) => l.runId === runId);
  const sum = (pred: (l: (typeof runLedger)[number]) => boolean) => runLedger.filter(pred).reduce((a, l) => a + l.amount, 0);
  const revenue = sum((l) => l.kind === "revenue");
  const payouts = sum((l) => l.kind === "cost" && !l.mirrored);

  const stats = {
    "Reports received": reports.length,
    "Reports accepted": accepted.length,
    "Reports rejected": reports.filter((r) => r.status === "rejected").length,
    "Applicants screened": db.applications.filter((a) => a.runId === runId).length,
    "AI tester passes": aiDone.length,
    "Rules hash (HCS)": run.rules?.hash ?? "-",
    "Closed because": reason,
  };

  await settleStage(runId, "recruit", {
    title: `Recruiting closed: ${reason.replaceAll("_", " ")}`,
    detail: `${stats["Applicants screened"]} applicant(s) screened, ${reports.length} report(s) received, ${accepted.length} accepted.`,
    via: ["agent"],
  });

  const useClaude = llmConfigured() && (accepted.length > 0 || aiDone.length > 0);
  const sources = [accepted.length ? `${accepted.length} accepted human report(s)` : "", aiDone.length ? `${aiDone.length} AI tester pass(es)` : ""].filter(Boolean).join(" and ");
  const writing = await step(runId, {
    stage: "deliver",
    title: useClaude ? `Claude is writing the final report from ${sources}` : "Writing the final report",
    detail: useClaude ? "Merges duplicate issues across human and AI testers, ranks them by severity and shows who found each." : "No accepted reports to synthesize, so the template report is used.",
    via: [useClaude ? "claude" : "agent"],
  });
  let markdown = "";
  try {
    const s = await synthesizeReport(run, accepted, stats, aiDone);
    markdown = s.markdown;
    await mirrorInference(runId, s.costUsd, s.receipt, `final report ${runId}`);
    await writing.done({ title: "Final report written", detail: `${markdown.split(/\s+/).length} words for the builder.`, money: await inferenceMoney(s.costUsd) });
  } catch (err) {
    markdown = `# Nexora test report: ${run.product.name}\n\nReport synthesis failed: ${(err as Error).message}\n`;
    await writing.fail({ title: "Report synthesis failed; a stub was delivered", detail: errText(err) });
  }
  const hash = sha256(markdown);
  let fileId: string | undefined;
  if (agentConfigured()) {
    // HFS charges for bytes x lifetime (about 1.8 HBAR per KB on testnet), so a full report would cost
    // more than a small run earns. The file is a short receipt carrying the report's sha256; the report
    // itself is served on the run page and its hash is also anchored on HCS.
    const storing = await step(runId, {
      stage: "deliver",
      title: "Storing the delivery receipt on Hedera File Service",
      detail: "A short file with the report's sha256, so anyone can check the report on this page against it.",
      via: ["hfs"],
    });
    try {
      const receipt = [
        "Nexora delivery receipt",
        `run: ${runId}`,
        `product: ${run.product.name.slice(0, 80)}`,
        `url: ${run.product.url.slice(0, 200)}`,
        `closed: ${new Date().toISOString()} (${reason})`,
        `report_sha256: ${hash}`,
        `report_bytes: ${Buffer.byteLength(markdown, "utf8")}`,
        `human_reports: ${accepted.length} accepted of ${reports.length}`,
        `ai_passes: ${aiDone.length}${aiDone.length ? ` (readiness ${aiDone.map((t) => t.readiness ?? "-").join(", ")})` : ""}`,
        `rules_sha256: ${run.rules?.hash ?? "-"}`,
        `report: /runs/${runId}/report`,
      ].join("\n");
      fileId = (await storeFile(receipt, `Nexora receipt ${runId}`)).fileId;
      await storing.done({ title: `Delivery receipt stored on HFS as ${fileId}`, detail: `${Buffer.byteLength(receipt, "utf8")} bytes, with the report's sha256.`, refs: { fileId, hash } });
    } catch (err) {
      console.error("[hfs] store failed:", (err as Error).message);
      await storing.fail({ title: "HFS storage failed; the report is still on this page", detail: errText(err) });
    }
  }
  const deliveredHcs = await publishSafe("jobs", "run.delivered", { run: runId, file: fileId, report_sha256: hash, accepted: accepted.length, reason });
  await trail(runId, { stage: "deliver", status: deliveredHcs ? "done" : "skipped", title: deliveredHcs ? "Delivery published to HCS with the report's sha256" : "Delivery not published (HCS unavailable)", via: ["hcs"], refs: { hcs: deliveredHcs, hash, fileId } });

  const remaining = escrowRemaining(await readDb(), runId);
  const payer = refundTarget(run);
  if (remaining > 0 && payer) await refundEscrow(runId, payer, remaining, reason);
  else await trail(runId, { stage: "settle", status: "skipped", title: "No unused escrow to refund", detail: "Every escrowed HBAR paid for accepted work.", via: ["agent"] });

  // Re-read the ledger here: the final report's own Claude call was mirrored after the snapshot above.
  const inference = (await readDb()).ledger
    .filter((l) => l.runId === runId && l.kind === "cost" && Boolean(l.mirrored))
    .reduce((a, l) => a + l.amount, 0);
  const pnlHcs = await publishSafe("ledger", "run.pnl", {
    run: runId,
    escrow_hbar: toHbar(run.payment?.amount ?? 0),
    revenue_hbar: toHbar(revenue),
    payouts_hbar: toHbar(payouts),
    inference_hbar: toHbar(inference),
    refund_hbar: toHbar(Math.max(0, remaining)),
    margin_hbar: toHbar(revenue - payouts - inference),
    note: "network fees reconciled from Mirror Node",
  });
  await trail(runId, {
    stage: "settle",
    status: pnlHcs ? "done" : "skipped",
    title: `Run P&L posted to the HCS ledger: ${toHbar(revenue - payouts - inference).toFixed(4)} ℏ margin`,
    detail: `Revenue ${toHbar(revenue)} ℏ, paid to people ${toHbar(payouts)} ℏ, Claude inference ${toHbar(inference).toFixed(4)} ℏ. Network fees are reconciled from the Mirror Node on the Books page.`,
    via: ["agent", "hcs"],
    refs: { hcs: pnlHcs },
    money: { amount: revenue - payouts - inference, flow: "revenue", label: "run margin" },
  });

  await mutate((d) => {
    const r = d.runs.find((x) => x.id === runId);
    if (!r) return;
    r.status = "closed";
    r.closedAt = new Date().toISOString();
    r.delivery = { fileId, hash, hcs: deliveredHcs, markdown, fileKind: fileId ? "receipt" : undefined };
  });
  await trail(runId, { stage: "settle", title: "Run closed", detail: "Report delivered, testers paid, unused escrow returned.", via: ["agent"] });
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

/** A tick may hold the cross-instance lease this long; matches the function's max duration. */
export const TICK_LEASE_MS = 300_000;

export type TickResult = "ran" | "busy" | "throttled" | "not_ready" | "idle";

/**
 * Whether a tick has anything to do right now: runs awaiting payment or open, reports or AI
 * passes in flight, or an incoming transfer in the scan window that has not been handled.
 * Read-only (db + Mirror Node), so the lazy tick can skip idle passes without writing.
 */
export async function agentHasWork(db: DbShape): Promise<boolean> {
  if (db.runs.some((r) => r.status === "awaiting_payment" || r.status === "open")) return true;
  if (db.reports.some((r) => r.status === "pending" || r.status === "processing")) return true;
  if ((db.aiTests ?? []).some((t) => t.status === "queued" || t.status === "running")) return true;
  if (!agentConfigured()) return false;
  const me = agent().accountId.toString();
  const transfers = await incomingTransfers(me, isoToTs(new Date(Date.now() - 3600_000 - 60_000).toISOString()));
  const seen = new Set(db.agent.seenPaymentTxIds);
  return transfers.some((t) => !seen.has(t.tx.transaction_id));
}

/**
 * One pass of the agent loop. Never runs twice at once: in-process via `ticking`, and on the
 * remote store (several serverless instances) via a lease in the db taken by compare-and-swap.
 * `minIntervalMs` skips the pass if another one started that recently (used by the lazy tick).
 */
export async function tick(opts: { minIntervalMs?: number; idleFullTickMs?: number } = {}): Promise<TickResult> {
  if (ticking) return "busy";
  ticking = true;
  let owner: string | null = null;
  let released = false;
  try {
    if (remoteStore()) {
      // Never act on an empty remote store: it would re-scan old payments as new.
      if (!(await storeReady())) return "not_ready";
      // Each write is a billed Blob operation: when nothing needs doing, only run a full
      // pass (pricing, notices, Bloxchain sync) every `idleFullTickMs`.
      if (opts.idleFullTickMs) {
        const db = await readDb();
        const last = db.agent.lastTickAt ? new Date(db.agent.lastTickAt).getTime() : 0;
        if (Date.now() - last < opts.idleFullTickMs && !(await agentHasWork(db))) return "idle";
      }
      const me = newId("tick");
      const got = await mutate((d): TickResult | "ok" => {
        const now = Date.now();
        const lease = d.agent.tickLease;
        if (lease && new Date(lease.until).getTime() > now) return "busy";
        if (opts.minIntervalMs && lease && now - new Date(lease.startedAt).getTime() < opts.minIntervalMs) return "throttled";
        d.agent.tickLease = { owner: me, startedAt: new Date(now).toISOString(), until: new Date(now + TICK_LEASE_MS).toISOString() };
        return "ok";
      });
      if (got !== "ok") return got;
      owner = me;
    }
    await scanPayments().catch((e) => console.error("[tick] payments:", (e as Error).message));
    await startAiTests().catch((e) => console.error("[tick] ai testers:", (e as Error).message));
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
      const now = new Date().toISOString();
      d.agent.lastTickAt = now;
      if (owner && d.agent.tickLease?.owner === owner) d.agent.tickLease.until = now;
    });
    released = true;
    return "ran";
  } finally {
    ticking = false;
    if (owner && !released) {
      await mutate((d) => {
        if (d.agent.tickLease?.owner === owner) d.agent.tickLease.until = new Date().toISOString();
      }).catch((e) => console.error("[tick] lease release:", (e as Error).message));
    }
  }
}

export function status() {
  return { agent: agentConfigured(), llm: llmConfigured() };
}
