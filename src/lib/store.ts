import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { DbShape } from "./types";

/**
 * A small JSON-file store. Nexora runs as a single server process, so an in-process
 * mutex plus atomic file replacement is enough. The public audit trail lives on HCS;
 * this file is the agent's working memory and can be rebuilt from HCS + Mirror Node.
 */

const DATA_DIR = process.env.NEXORA_DATA_DIR ?? path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "nexora.json");

function empty(): DbShape {
  return {
    version: 1,
    runs: [],
    applications: [],
    reports: [],
    ledger: [],
    agent: { mode: "normal", priceMultiplier: 1, seenPaymentTxIds: [], notices: [] },
    trail: [],
    aiTests: [],
  };
}

let chain: Promise<unknown> = Promise.resolve();

async function load(): Promise<DbShape> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return { ...empty(), ...(JSON.parse(raw) as DbShape) };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw err;
  }
}

async function save(db: DbShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, DB_FILE);
}

/** Read a snapshot. Waits for queued writes so reads never see half-applied changes. */
export async function readDb(): Promise<DbShape> {
  await chain.catch(() => undefined);
  return load();
}

/**
 * Apply a change atomically. All mutations are serialized, so check-then-act logic
 * (e.g. "only pay a report that is still pending") is safe inside `fn`.
 */
export function mutate<T>(fn: (db: DbShape) => T | Promise<T>): Promise<T> {
  const next = chain.catch(() => undefined).then(async () => {
    const db = await load();
    const result = await fn(db);
    await save(db);
    return result;
  });
  chain = next;
  return next;
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(5).toString("hex")}`;
}

export function newPaymentCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let s = "";
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `NXR-${s}`;
}
