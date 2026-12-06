import { agentConfigured, env, llmConfigured, topicsConfigured } from "./config";
import { computeBooks } from "./agent/ledger";
import { computeRunway, type Runway } from "./agent/runs";
import { agent } from "./hedera/client";
import { feesPaidBy } from "./hedera/mirror";
import { readDb } from "./store";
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

export async function loadDb() {
  return readDb();
}
