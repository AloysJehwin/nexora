import { mutate, newId } from "../store";
import type { Application, DbShape, LedgerEntry, Report, Run, TrailEvent, TrailStage } from "../types";

/**
 * The run workflow log. Every background step the agent takes for a run is written here, so the
 * builder can watch the run live: which system acted (Claude, the policy engine, the Mirror Node,
 * HCS, HFS, Bloxchain), what it decided, what it cost and the proof. A failure to log never
 * blocks a payment path.
 */

type Patch = Partial<Pick<TrailEvent, "title" | "detail" | "refs" | "money" | "via" | "status">>;
type NewEvent = Omit<TrailEvent, "id" | "ts" | "runId" | "status"> & { status?: TrailEvent["status"]; ts?: string };

const MAX_EVENTS = 5000;

async function write(fn: (events: TrailEvent[]) => void): Promise<void> {
  try {
    await mutate((db) => {
      db.trail ??= [];
      fn(db.trail);
      if (db.trail.length > MAX_EVENTS) db.trail.splice(0, db.trail.length - MAX_EVENTS);
    });
  } catch (err) {
    console.error("[trail] write failed:", (err as Error).message);
  }
}

/** Record a finished step. */
export async function trail(runId: string, e: NewEvent): Promise<void> {
  const ev: TrailEvent = { ...e, id: newId("ev"), runId, ts: e.ts ?? new Date().toISOString(), status: e.status ?? "done" };
  await write((events) => events.push(ev));
}

export interface Step {
  id: string;
  done(p?: Patch): Promise<void>;
  fail(p?: Patch): Promise<void>;
}

/** Record a step that is under way; the run page shows it as live until `done` or `fail`. */
export async function step(runId: string, e: NewEvent): Promise<Step> {
  const id = newId("ev");
  const ev: TrailEvent = { ...e, id, runId, ts: new Date().toISOString(), status: "active" };
  await write((events) => events.push(ev));
  const finish = (status: TrailEvent["status"]) => (p: Patch = {}) =>
    write((events) => {
      const x = events.find((y) => y.id === id);
      if (x) Object.assign(x, { status, ...p, endedAt: new Date().toISOString() });
    });
  return { id, done: finish("done"), fail: finish("failed") };
}

/**
 * Finish the latest live step of a stage (e.g. "waiting for escrow" once the payment lands).
 * If no step is live (a run created before the log existed), the event is added instead.
 */
export async function settleStage(runId: string, stage: TrailStage, e: Omit<NewEvent, "stage">): Promise<void> {
  await write((events) => {
    const now = new Date().toISOString();
    for (let i = events.length - 1; i >= 0; i--) {
      const x = events[i];
      if (x.runId === runId && x.stage === stage && x.status === "active") {
        Object.assign(x, { ...e, status: e.status ?? "done", endedAt: now });
        return;
      }
    }
    events.push({ ...e, id: newId("ev"), runId, stage, ts: now, status: e.status ?? "done" });
  });
}

/* ------------------------------------------------------------------ */
/* Read side                                                            */
/* ------------------------------------------------------------------ */

/** Events for one run. Runs created before the log existed get a trail rebuilt from their records. */
export function trailFor(db: DbShape, runId: string): { events: TrailEvent[]; rebuilt: boolean } {
  const run = db.runs.find((r) => r.id === runId);
  if (!run) return { events: [], rebuilt: false };
  const events = (db.trail ?? []).filter((e) => e.runId === runId);
  // Finished steps sit where they finished, so the log reads in the order things happened.
  const at = (e: TrailEvent) => e.endedAt ?? e.ts;
  if (events.length) return { events: events.sort((a, b) => at(a).localeCompare(at(b))), rebuilt: false };
  return { events: rebuildTrail(db, run), rebuilt: true };
}

function rebuildTrail(db: DbShape, run: Run): TrailEvent[] {
  const out: TrailEvent[] = [];
  let n = 0;
  const add = (e: Omit<TrailEvent, "id" | "runId">) => out.push({ ...e, id: `bf_${run.id}_${n++}`, runId: run.id });
  const ledger = db.ledger.filter((l) => l.runId === run.id);
  const at = (iso: string | undefined, plusMs = 0) => new Date(new Date(iso ?? run.createdAt).getTime() + plusMs).toISOString();

  add({ ts: run.createdAt, stage: "order", status: "done", title: `Order received: ${run.product.name}`, detail: `${run.testersWanted} tester(s)${run.securityReview ? " and a security review" : ""}.`, via: ["builder"] });
  add({
    ts: at(run.createdAt, 1),
    stage: "intake",
    status: run.intake.allowed ? "done" : "failed",
    title: run.intake.allowed ? "Brief approved at intake" : `Brief refused: ${run.intake.reasonCode.replaceAll("_", " ")}`,
    detail: run.intake.notes,
    via: run.intake.by === "llm" ? ["policy", "claude"] : ["policy"],
  });
  if (!run.intake.allowed) return out;
  add({ ts: at(run.createdAt, 2), stage: "quote", status: "done", title: "Quote issued", detail: quoteLine(run), via: ["agent"], money: { amount: run.quote.total, flow: "in", label: "escrow due" } });

  if (run.payment) {
    const escrow = ledger.find((l) => l.kind === "escrow_in");
    add({
      ts: run.payment.consensusAt,
      stage: "escrow",
      status: "done",
      title: "Escrow detected on the Mirror Node",
      detail: `${run.payment.slots} tester place(s)${run.payment.review ? " and a review" : ""} funded. ${run.payment.outside ? "Outside payer." : "Team wallet: internal, not counted as outside revenue."}`,
      via: ["mirror", "agent"],
      refs: { txId: run.payment.txId, account: run.payment.payer, hcs: escrow?.hcs },
      money: { amount: run.payment.amount, flow: "in", label: "escrow (a liability)" },
    });
  } else if (run.status === "awaiting_payment") {
    add({ ts: at(run.createdAt, 3), stage: "escrow", status: "active", title: "Waiting for the escrow payment", detail: `Memo ${run.code}.`, via: ["mirror"] });
  }
  if (run.rules) {
    add({ ts: at(run.openedAt, 1), stage: "commit", status: "done", title: "Rules committed to HCS before recruiting", detail: `sha256 ${run.rules.hash.slice(0, 16)}…`, via: ["agent", "hcs"], refs: { hcs: run.rules.hcs, hash: run.rules.hash } });
  }
  for (const a of db.applications.filter((x) => x.runId === run.id)) add(screenEvent(a));
  for (const r of db.reports.filter((x) => x.runId === run.id).sort((a, b) => a.submittedAt.localeCompare(b.submittedAt))) {
    for (const e of reportEvents(r, ledger)) add(e);
  }
  const refund = ledger.find((l) => l.kind === "refund");
  if (run.delivery) {
    // Delivery happens before the refund in closeRun; place it just ahead of the refund line.
    add({
      ts: refund ? at(refund.ts, -1) : at(run.closedAt, -2),
      stage: "deliver",
      status: "done",
      title: run.delivery.fileId ? `${run.delivery.fileKind === "receipt" ? "Delivery receipt" : "Final report"} stored on HFS as ${run.delivery.fileId}` : "Final report written",
      detail: `sha256 ${run.delivery.hash.slice(0, 16)}…`,
      via: ["claude", "hfs", "hcs"],
      refs: { fileId: run.delivery.fileId, hcs: run.delivery.hcs, hash: run.delivery.hash },
    });
  }
  if (refund) {
    add({ ts: refund.ts, stage: "settle", status: "done", title: "Unused escrow refunded to the payer", detail: refund.note, via: ["hedera"], refs: { txId: refund.txId, account: refund.counterparty, hcs: refund.hcs }, money: { amount: refund.amount, flow: "refund" } });
  }
  if (run.status === "closed") add({ ts: at(run.closedAt), stage: "settle", status: "done", title: "Run closed, P&L posted to the HCS ledger", via: ["agent", "hcs"] });
  return out.sort((a, b) => a.ts.localeCompare(b.ts));
}

export function quoteLine(run: Run): string {
  const per = run.quote.pricePerReport / 1e8;
  const parts = run.testersWanted ? [`${run.testersWanted} × ${per} ℏ per accepted report`] : [];
  if (run.securityReview) parts.push(`${run.quote.reviewPrice / 1e8} ℏ security review`);
  if (run.quote.aiTesters) parts.push(`${run.quote.aiTesters} × ${(run.quote.aiTesterPrice ?? 0) / 1e8} ℏ AI tester`);
  return `${parts.join(" + ")} = ${run.quote.total / 1e8} ℏ escrow. Each accepted tester receives ${run.quote.testerPayout / 1e8} ℏ.${run.quote.priceMultiplier !== 1 ? ` Adaptive price ×${run.quote.priceMultiplier}.` : ""}`;
}

export function screenEvent(a: Application): Omit<TrailEvent, "id" | "runId"> {
  const c = a.screening.checks;
  const facts = [
    a.screening.accountCreatedAt ? `account created ${a.screening.accountCreatedAt.slice(0, 10)}` : null,
    a.screening.fundingParent ? `first funded by ${a.screening.fundingParent}` : null,
    typeof c.siblings_with_same_parent === "number" ? `${c.siblings_with_same_parent} sibling(s) on this run` : null,
  ].filter(Boolean);
  return {
    ts: a.createdAt,
    stage: "recruit",
    status: a.screening.status === "accepted" ? "done" : "warn",
    title: `Applicant ${a.account} ${a.screening.status === "accepted" ? "passed screening" : `rejected: ${a.screening.reasonCode.replaceAll("_", " ")}`}`,
    detail: [a.screening.detail, facts.join(", ")].filter(Boolean).join(" "),
    via: ["mirror", "policy", "hcs"],
    subject: a.account,
    refs: { account: a.account, hcs: a.hcs },
  };
}

function reportEvents(r: Report, ledger: LedgerEntry[]): Omit<TrailEvent, "id" | "runId">[] {
  const out: Omit<TrailEvent, "id" | "runId">[] = [];
  const t = (ms: number) => new Date(new Date(r.submittedAt).getTime() + ms).toISOString();
  out.push({ ts: r.submittedAt, stage: "test", status: "done", title: `Report received from ${r.account}`, detail: `${r.role}, ${r.findings.split(/\s+/).length} words of findings.`, via: ["tester"], subject: r.account });
  if (r.verification) {
    out.push({ ts: t(1), stage: "test", status: r.verification.status === "verified" || r.verification.status === "skipped" ? "done" : "warn", title: `On-chain usage: ${r.verification.status.replaceAll("_", " ")}`, detail: r.verification.detail, via: ["mirror"], subject: r.account, refs: { txId: r.verification.txId } });
  }
  if (r.grade) {
    out.push({ ts: t(2), stage: "test", status: "done", title: `Graded ${r.grade.score}/100 by ${r.grade.model === "heuristic" ? "the offline heuristic" : "Claude"}`, detail: r.grade.summary, via: [r.grade.model === "heuristic" ? "policy" : "claude"], subject: r.account, money: r.grade.costUsd ? { amount: 0, flow: "cost", usd: r.grade.costUsd, label: "inference" } : undefined });
  }
  if (r.decision) {
    out.push({ ts: t(3), stage: "test", status: r.decision.outcome === "accept" ? "done" : r.decision.outcome === "reject" ? "warn" : "active", title: `Policy decision: ${r.decision.outcome} (${r.decision.reasonCode.replaceAll("_", " ")})`, detail: r.decision.detail, via: ["policy", "hcs"], subject: r.account, refs: { hcs: r.decision.hcs } });
  }
  if (r.payout) {
    const rev = ledger.find((l) => l.kind === "revenue" && l.note.includes(r.id));
    out.push({
      ts: t(4),
      stage: "pay",
      status: r.payout.status === "failed" ? "failed" : r.payout.status === "scheduled" ? "active" : "done",
      title: r.payout.rail === "base" ? `Paid in USDC on Base from the Bloxchain Account` : r.payout.rail === "hedera-scheduled" ? "Payout scheduled for human co-signature" : `Paid ${r.payout.amount / 1e8} ℏ to ${r.account}`,
      detail: rev ? `Revenue recognized: ${rev.amount / 1e8} ℏ. Margin on this report: ${(rev.amount - r.payout.amount) / 1e8} ℏ before inference and fees.` : r.payout.error,
      via: r.payout.rail === "base" ? ["bloxchain"] : ["hedera"],
      subject: r.account,
      refs: { txId: r.payout.txId, url: r.payout.explorerUrl },
      money: { amount: r.payout.amount, flow: "out", label: "tester payout" },
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Stage overview                                                       */
/* ------------------------------------------------------------------ */

export type StageState = "done" | "active" | "pending" | "failed" | "skipped";
export interface StageView {
  key: "order" | "escrow" | "commit" | "recruit" | "test" | "pay" | "deliver" | "settle";
  label: string;
  state: StageState;
  note: string;
}

/** The eight stages a builder sees across the top of the run page, derived from the run's records. */
export function stagesFor(run: Run, apps: Application[], reports: Report[]): StageView[] {
  const refused = run.status === "refused";
  const funded = Boolean(run.payment);
  const closed = run.status === "closed";
  const closing = run.status === "closing";
  const passed = apps.filter((a) => a.screening.status === "accepted").length;
  const graded = reports.filter((r) => r.decision).length;
  const working = reports.some((r) => r.status === "pending" || r.status === "processing");
  const accepted = reports.filter((r) => r.status === "accepted");
  const paid = reports.filter((r) => r.payout && r.payout.status !== "failed");
  const paidAmount = paid.reduce((a, r) => a + (r.payout?.amount ?? 0), 0);
  const after = (cond: boolean, active: boolean): StageState => (refused ? "skipped" : cond ? "done" : active ? "active" : "pending");

  return [
    { key: "order", label: "Brief & intake", state: refused ? "failed" : "done", note: refused ? run.intake.reasonCode.replaceAll("_", " ") : run.intake.by === "llm" ? "approved by Claude + policy" : "approved by policy" },
    { key: "escrow", label: "Escrow", state: after(funded, run.status === "awaiting_payment"), note: funded ? `${run.payment!.amount / 1e8} ℏ received` : refused ? "no payment taken" : `${run.quote.total / 1e8} ℏ due` },
    { key: "commit", label: "Rules on HCS", state: after(Boolean(run.rules), false), note: run.rules?.hcs ? `#${run.rules.hcs.sequence}` : run.rules ? "hashed" : "before recruiting" },
    { key: "recruit", label: "Recruit & screen", state: after(closed || closing, run.status === "open"), note: funded ? `${passed}/${apps.length} applicant(s) passed` : "after escrow" },
    { key: "test", label: "Verify & grade", state: after(closed || closing, run.status === "open" || working), note: graded ? `${graded} graded, ${accepted.length} accepted` : working ? "grading…" : closed || closing ? "no reports submitted" : "awaiting reports" },
    { key: "pay", label: "Pay testers", state: after(closed || closing, run.status === "open" && accepted.length > 0), note: paid.length ? `${paid.length} paid · ${paidAmount / 1e8} ℏ` : closed || closing ? "nobody to pay" : "per accepted report" },
    { key: "deliver", label: "Report + HFS receipt", state: after(Boolean(run.delivery), closing), note: run.delivery?.fileId ?? (run.delivery ? "written" : "at close") },
    { key: "settle", label: "Refund & P&L", state: after(closed, closing), note: run.refund?.status === "sent" ? `${run.refund.amount / 1e8} ℏ refunded` : closed ? "settled" : "at close" },
  ];
}
