import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import type { DbShape } from "./types";

/**
 * The agent's working memory: one JSON document. The public audit trail lives on HCS;
 * this document can be rebuilt from HCS + Mirror Node.
 *
 * Two backends, same semantics (read-after-write, no lost updates):
 * - file (default, local dev): a single server process, so an in-process mutex plus
 *   atomic file replacement is enough.
 * - blob (Vercel): a private Vercel Blob. Reads bypass the CDN (`useCache: false`) so
 *   they always see the latest write, and every write is a compare-and-swap on the
 *   blob's ETag (`ifMatch`), retried on conflict, so concurrent instances never lose updates.
 *
 * The blob backend is used when a Blob credential is present (BLOB_READ_WRITE_TOKEN or
 * BLOB_STORE_ID), unless NEXORA_STORE=file forces the file. NEXORA_STORE=blob forces the blob.
 */

const DATA_DIR = process.env.NEXORA_DATA_DIR ?? path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "nexora.json");
const DB_DOC = "nexora/db.json";

export function remoteStore(): boolean {
  const forced = process.env.NEXORA_STORE;
  if (forced) return forced === "blob";
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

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

function parseDb(raw: string): DbShape {
  return { ...empty(), ...(JSON.parse(raw) as DbShape) };
}

let chain: Promise<unknown> = Promise.resolve();

// ---------- file backend ----------

async function fileLoad(): Promise<DbShape> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return parseDb(raw);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw err;
  }
}

async function fileSave(db: DbShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, DB_FILE);
}

// ---------- blob backend (generic JSON documents) ----------

const blobCache = new Map<string, { etag: string; raw: string }>();

/** Latest content of a private blob, straight from origin. Unchanged content costs a 304. */
async function blobGet(pathname: string): Promise<{ raw: string; etag: string } | null> {
  const { get } = await import("@vercel/blob");
  const cached = blobCache.get(pathname);
  const res = await get(pathname, { access: "private", useCache: false, ifNoneMatch: cached?.etag });
  if (!res) {
    blobCache.delete(pathname);
    return null;
  }
  if (res.statusCode === 304 && cached) return cached;
  const raw = await new Response(res.stream).text();
  const entry = { raw, etag: res.blob.etag };
  blobCache.set(pathname, entry);
  return entry;
}

/**
 * The blob's current ETag from the Blob API, or null if it does not exist. Compare-and-swap
 * must use this one: the ETag header on a content read can be transformed on the way
 * (e.g. weakened by compression) and then never matches.
 */
async function blobEtag(pathname: string): Promise<string | null> {
  const { head, BlobNotFoundError } = await import("@vercel/blob");
  try {
    return (await head(pathname)).etag;
  } catch (err) {
    if (err instanceof BlobNotFoundError) return null;
    throw err;
  }
}

/** Write a blob. With `ifMatch` it is a compare-and-swap; with `null` it only creates (fails if it exists). */
async function blobPut(pathname: string, raw: string, ifMatch: string | null): Promise<void> {
  const { put } = await import("@vercel/blob");
  const res = await put(pathname, raw, {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
    ...(ifMatch ? { allowOverwrite: true, ifMatch } : { allowOverwrite: false }),
  });
  blobCache.set(pathname, { raw, etag: res.etag });
}

async function isConflict(err: unknown): Promise<boolean> {
  const { BlobPreconditionFailedError } = await import("@vercel/blob");
  if (err instanceof BlobPreconditionFailedError) return true;
  // Creating a blob that another instance created first.
  return /already exists|precondition/i.test((err as Error)?.message ?? "");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Replacer = (key: string, value: unknown) => unknown;

/**
 * Read-modify-write a JSON blob with optimistic concurrency. `fn` may run more than once
 * (on a conflict it re-runs against the fresh copy), so it must only change the value it gets.
 * Writes are skipped when `fn` changes nothing.
 */
async function blobMutate<D, T>(
  pathname: string,
  parse: (raw: string) => D,
  fallback: (() => D | Promise<D>) | null,
  fn: (doc: D) => T | Promise<T>,
  replacer?: Replacer,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    // ETag first, then content: the content is that version or newer, so a stale read can
    // only make the conditional write fail and retry, never overwrite a newer version.
    const etag = await blobEtag(pathname);
    const cur = etag ? await blobGet(pathname) : null;
    if (!cur && !fallback) throw new Error(`[store] ${pathname} is missing: seed the remote store first`);
    const doc = cur ? parse(cur.raw) : await fallback!();
    const before = cur ? JSON.stringify(doc, replacer) : null;
    const result = await fn(doc);
    const after = JSON.stringify(doc, replacer);
    if (after === before) return result;
    try {
      await blobPut(pathname, after, cur ? etag : null);
      return result;
    } catch (err) {
      if (attempt < 10 && (await isConflict(err))) {
        await sleep(40 + Math.random() * 120 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
}

/** A JSON document other than the main db (e.g. the Bloxchain results), stored next to it. */
export async function readJsonDoc<D>(name: string): Promise<D | null> {
  const cur = await blobGet(`nexora/${name}`);
  return cur ? (JSON.parse(cur.raw) as D) : null;
}

export function mutateJsonDoc<D, T>(
  name: string,
  initial: () => D | Promise<D>,
  fn: (doc: D) => T | Promise<T>,
  replacer?: Replacer,
): Promise<T> {
  return blobMutate(`nexora/${name}`, (raw) => JSON.parse(raw) as D, initial, fn, replacer);
}

/** Overwrite (or create) a remote document. Only for seeding. */
export async function seedRemoteDoc(name: string, raw: string): Promise<void> {
  const pathname = name === "db.json" ? DB_DOC : `nexora/${name}`;
  await blobPut(pathname, raw, await blobEtag(pathname));
}

// ---------- public API ----------

/** False only when the remote store is selected but has not been seeded yet. */
export async function storeReady(): Promise<boolean> {
  if (!remoteStore()) return true;
  return (await blobGet(DB_DOC)) !== null;
}

/** Read a snapshot. Waits for queued writes so reads never see half-applied changes. */
export async function readDb(): Promise<DbShape> {
  await chain.catch(() => undefined);
  if (!remoteStore()) return fileLoad();
  const cur = await blobGet(DB_DOC);
  return cur ? parseDb(cur.raw) : empty();
}

/**
 * Apply a change atomically. All mutations are serialized (in-process, and across
 * instances by compare-and-swap), so check-then-act logic (e.g. "only pay a report that
 * is still pending") is safe inside `fn`. Keep `fn` synchronous and free of side effects
 * outside the db it receives: on the remote store it can be re-run after a conflict.
 */
export function mutate<T>(fn: (db: DbShape) => T | Promise<T>): Promise<T> {
  const next = chain.catch(() => undefined).then(async () => {
    if (remoteStore()) return blobMutate(DB_DOC, parseDb, null, fn);
    const db = await fileLoad();
    const result = await fn(db);
    await fileSave(db);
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
