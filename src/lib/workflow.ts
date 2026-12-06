import { env } from "./config";
import { stagesFor, trailFor, type StageView } from "./agent/trail";
import type { DbShape, RunStatus, TrailEvent } from "./types";

/** Where one run's money went, from the local ledger (every line is also on the HCS ledger topic). */
export interface RunMoney {
  escrow: number;
  revenue: number;
  payouts: number;
  inference: number;
  inferenceUsd: number;
  refunded: number;
  held: number;
  margin: number;
}

/** How much of each service this run used, so builders see what Hedera, Claude and Bloxchain each did. */
export interface RunUsage {
  hcsMessages: number;
  transfers: number;
  files: number;
  mirrorChecks: number;
  claudeCalls: number;
  claudeUsd: number;
  baseTransfers: number;
}

export interface WorkflowSnapshot {
  runId: string;
  status: RunStatus;
  network: string;
  live: boolean;
  rebuilt: boolean;
  stages: StageView[];
  events: TrailEvent[];
  money: RunMoney;
  usage: RunUsage;
  at: string;
}

function runUsage(db: DbShape, runId: string, events: TrailEvent[]): RunUsage {
  const hcs = new Set<string>();
  const ledger = db.ledger.filter((l) => l.runId === runId);
  for (const e of events) if (e.refs?.hcs) hcs.add(`${e.refs.hcs.topicId}#${e.refs.hcs.sequence}`);
  for (const l of ledger) if (l.hcs) hcs.add(`${l.hcs.topicId}#${l.hcs.sequence}`);
  const run = db.runs.find((r) => r.id === runId);
  for (const ref of [run?.rules?.hcs, run?.delivery?.hcs, ...db.applications.filter((a) => a.runId === runId).map((a) => a.hcs), ...db.reports.filter((r) => r.runId === runId).map((r) => r.decision?.hcs)]) {
    if (ref) hcs.add(`${ref.topicId}#${ref.sequence}`);
  }
  const mirrored = ledger.filter((l) => l.kind === "cost" && l.mirrored);
  return {
    hcsMessages: hcs.size,
    transfers: ledger.filter((l) => l.txId && !l.txId.startsWith("0x") && (l.kind === "refund" || (l.kind === "cost" && !l.mirrored))).length,
    files: run?.delivery?.fileId ? 1 : 0,
    mirrorChecks: events.filter((e) => e.via.includes("mirror") && e.status !== "active").length,
    claudeCalls: mirrored.length,
    claudeUsd: mirrored.reduce((a, l) => a + (l.usd ?? 0), 0),
    baseTransfers: ledger.filter((l) => l.kind === "cost" && l.category.endsWith("_base")).length,
  };
}

export function runMoney(db: DbShape, runId: string): RunMoney {
  const m: RunMoney = { escrow: 0, revenue: 0, payouts: 0, inference: 0, inferenceUsd: 0, refunded: 0, held: 0, margin: 0 };
  for (const l of db.ledger) {
    if (l.runId !== runId) continue;
    if (l.kind === "escrow_in") m.escrow += l.amount;
    else if (l.kind === "revenue") m.revenue += l.amount;
    else if (l.kind === "refund") m.refunded += l.amount;
    else if (l.kind === "cost" && l.mirrored) {
      m.inference += l.amount;
      m.inferenceUsd += l.usd ?? 0;
    } else if (l.kind === "cost") m.payouts += l.amount;
  }
  m.held = m.escrow - m.revenue - m.refunded;
  m.margin = m.revenue - m.payouts - m.inference;
  return m;
}

export function workflowSnapshot(db: DbShape, runId: string): WorkflowSnapshot | null {
  const run = db.runs.find((r) => r.id === runId);
  if (!run) return null;
  const apps = db.applications.filter((a) => a.runId === runId);
  const reports = db.reports.filter((r) => r.runId === runId);
  const { events, rebuilt } = trailFor(db, runId);
  const working = events.some((e) => e.status === "active") || reports.some((r) => r.status === "pending" || r.status === "processing");
  return {
    runId,
    status: run.status,
    network: env().HEDERA_NETWORK,
    live: run.status === "awaiting_payment" || run.status === "open" || run.status === "closing" || working,
    rebuilt,
    stages: stagesFor(run, apps, reports),
    events,
    money: runMoney(db, runId),
    usage: runUsage(db, runId, events),
    at: new Date().toISOString(),
  };
}
