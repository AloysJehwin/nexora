import { agentConfigured, env, llmConfigured, topicsConfigured } from "./config";
import { computeBooks } from "./agent/ledger";
import { computeRunway, type Runway } from "./agent/runs";
import { agent } from "./hedera/client";
import { feesPaidBy } from "./hedera/mirror";
import { kickAgent } from "./agent/kick";
import { readDb } from "./store";
import { HEDERA_LIST_USD, type Prices, type UnitCosts } from "./economics";
import type { DbShape } from "./types";

/** Read-side helpers for pages. Network reads are cached briefly in memory. */

const memo = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T | null> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  try {
    const value = await fn();
    memo.set(key, { at: Date.now(), value });
    return value;
  } catch (err) {
    console.error(`[view] ${key} failed:`, (err as Error).message);
    return (hit?.value as T) ?? null;
  }
}

export function agentAccountId(): string | null {
  return agentConfigured() ? agent().accountId.toString() : env().NEXORA_ACCOUNT_ID ?? null;
}

export async function agentSnapshot(db: DbShape) {
  const runway = agentConfigured() ? await cached<Runway | null>("runway", 15_000, () => computeRunway(db)) : null;
  return {
    account: agentAccountId(),
    network: env().HEDERA_NETWORK,
    mode: db.agent.mode,
    priceMultiplier: db.agent.priceMultiplier,
    lastTickAt: db.agent.lastTickAt,
    runway,
    configured: { agent: agentConfigured(), topics: topicsConfigured(), llm: llmConfigured() },
    topics: { jobs: env().NEXORA_TOPIC_JOBS, ledger: env().NEXORA_TOPIC_LEDGER, decisions: env().NEXORA_TOPIC_DECISIONS },
  };
}

export async function booksSnapshot(db: DbShape) {
  const books = computeBooks(db);
  const account = agentAccountId();
  const fees = account && agentConfigured() ? await cached("fees", 60_000, () => feesPaidBy(account)) : null;
  const networkFees = fees?.total ?? 0;
  return { books, networkFees, feeTxCount: fees?.count ?? 0, netMargin: books.margin - networkFees };
}

/** The db snapshot for a page. On Vercel this also schedules a throttled agent tick after the response. */
export async function loadDb() {
  const db = await readDb();
  kickAgent(db);
  return db;
}

/**
 * Unit costs for the business model. Claude costs are averaged from Nexora's own mirrored ledger
 * lines when there are any; otherwise the last live measurement is used and marked as such.
 */
export function unitCosts(db: DbShape, rate: number): { costs: UnitCosts; prices: Prices; source: Record<"grade" | "intake" | "synth", string> } {
  const mirrored = db.ledger.filter((l) => l.kind === "cost" && l.mirrored && typeof l.usd === "number");
  const avg = (prefix: string) => {
    const xs = mirrored.filter((l) => l.note.startsWith(prefix)).map((l) => l.usd!);
    return xs.length ? { v: xs.reduce((a, b) => a + b, 0) / xs.length, n: xs.length } : null;
  };
  const grade = avg("grading ");
  const intake = avg("intake review");
  const synth = avg("final report");
  const e = env();
  return {
    costs: {
      // Fallbacks: one live claude-opus-5-5 grading call and intake review measured on 2026-12-06; synthesis estimated.
      gradeUsd: grade?.v ?? 0.0333,
      intakeUsd: intake?.v ?? 0.0054,
      synthUsd: synth?.v ?? 0.1,
      hcsUsd: HEDERA_LIST_USD.hcsMessage,
      transferUsd: HEDERA_LIST_USD.cryptoTransfer,
      fileUsd: HEDERA_LIST_USD.fileCreate, // one short receipt file per run, no appends
    },
    prices: {
      pricePerReport: e.PRICE_PER_REPORT_HBAR,
      testerPayout: e.TESTER_PAYOUT_HBAR,
      reviewPrice: e.REVIEW_PRICE_HBAR,
      reviewerPayout: e.REVIEWER_PAYOUT_HBAR,
      hbarUsd: rate,
    },
    source: {
      grade: grade ? `average of ${grade.n} graded report(s) in the ledger` : "one live grading call, 2026-12-06",
      intake: intake ? `average of ${intake.n} intake review(s) in the ledger` : "one live intake review, 2026-12-06",
      synth: synth ? `average of ${synth.n} final report(s) in the ledger` : "estimate until the first Claude-written report",
    },
  };
}
