import { mirrorBase } from "../config";

/**
 * Read-only Mirror Node client. The agent uses it to detect payments, screen applicants,
 * verify that testers really used the product, and reconcile its own fees.
 */

export interface MirrorTransfer {
  account: string;
  amount: number; // tinybars, negative = debit
  is_approval?: boolean;
}

export interface MirrorTx {
  transaction_id: string; // 0.0.123-1700000000-000000001
  consensus_timestamp: string; // "1700000000.000000001"
  name: string; // CRYPTOTRANSFER, CONTRACTCALL, CONSENSUSSUBMITMESSAGE, ...
  result: string; // SUCCESS
  memo_base64?: string;
  entity_id?: string | null;
  charged_tx_fee?: number;
  transfers?: MirrorTransfer[];
}

export interface MirrorAccount {
  account: string;
  created_timestamp: string | null;
  evm_address?: string | null;
  balance?: { balance: number; timestamp: string };
  deleted?: boolean;
}

async function get<T>(pathOrUrl: string): Promise<T> {
  const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${mirrorBase()}${pathOrUrl}`;
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (res.status === 404) throw new MirrorNotFound(url);
  if (!res.ok) throw new Error(`mirror ${res.status} for ${url}`);
  return (await res.json()) as T;
}

export class MirrorNotFound extends Error {
  constructor(url: string) {
    super(`not found: ${url}`);
  }
}

export function payerOf(tx: MirrorTx): string {
  return tx.transaction_id.split("-")[0];
}

export function memoOf(tx: MirrorTx): string {
  return tx.memo_base64 ? Buffer.from(tx.memo_base64, "base64").toString("utf8") : "";
}

/** Consensus timestamp "1700000000.000000001" → ISO string (millisecond precision). */
export function tsToIso(ts: string): string {
  const [s, n = "0"] = ts.split(".");
  return new Date(Number(s) * 1000 + Math.floor(Number(n.padEnd(9, "0")) / 1e6)).toISOString();
}

/** ISO string → consensus-timestamp filter value. */
export function isoToTs(iso: string): string {
  const ms = new Date(iso).getTime();
  return `${Math.floor(ms / 1000)}.${String((ms % 1000) * 1e6).padStart(9, "0")}`;
}

export async function getAccount(id: string): Promise<MirrorAccount | null> {
  try {
    return await get<MirrorAccount>(`/api/v1/accounts/${encodeURIComponent(id)}?transactions=false`);
  } catch (err) {
    if (err instanceof MirrorNotFound) return null;
    throw err;
  }
}

export async function getTransaction(txId: string): Promise<MirrorTx | null> {
  try {
    const r = await get<{ transactions: MirrorTx[] }>(`/api/v1/transactions/${encodeURIComponent(txId)}`);
    return r.transactions.find((t) => t.result === "SUCCESS") ?? r.transactions[0] ?? null;
  } catch (err) {
    if (err instanceof MirrorNotFound) return null;
    throw err;
  }
}

/** Page through transactions involving an account. */
export async function listTransactions(
  account: string,
  opts: { order?: "asc" | "desc"; after?: string; type?: string; maxPages?: number; limit?: number } = {},
): Promise<MirrorTx[]> {
  const params = new URLSearchParams({
    "account.id": account,
    order: opts.order ?? "desc",
    limit: String(opts.limit ?? 100),
  });
  if (opts.type) params.set("transactiontype", opts.type);
  if (opts.after) params.set("timestamp", `gt:${opts.after}`);
  let next: string | null = `/api/v1/transactions?${params.toString()}`;
  const out: MirrorTx[] = [];
  let pages = 0;
  while (next && pages < (opts.maxPages ?? 5)) {
    const page: { transactions: MirrorTx[]; links?: { next?: string | null } } = await get(next);
    out.push(...page.transactions);
    next = page.links?.next ?? null;
    pages++;
  }
  return out;
}

/** Incoming HBAR transfers to `account` (net credit > 0), newest first. */
export async function incomingTransfers(account: string, afterTs?: string) {
  const txs = await listTransactions(account, { type: "CRYPTOTRANSFER", after: afterTs, order: "desc", maxPages: 5 });
  return txs
    .filter((t) => t.result === "SUCCESS")
    .map((t) => {
      const credit = (t.transfers ?? []).filter((x) => x.account === account).reduce((a, x) => a + x.amount, 0);
      return { tx: t, payer: payerOf(t), memo: memoOf(t), credit };
    })
    .filter((x) => x.credit > 0 && x.payer !== account);
}

/**
 * Who funded this account first. For portal/CryptoCreate accounts this is the creator;
 * for auto-created accounts it is the first sender. Returns null if unknown.
 */
export async function fundingParent(account: string): Promise<string | null> {
  const txs = await listTransactions(account, { order: "asc", maxPages: 1, limit: 10 });
  for (const t of txs) {
    if (t.result !== "SUCCESS") continue;
    const payer = payerOf(t);
    if (payer === account) continue;
    const credited = (t.transfers ?? []).some((x) => x.account === account && x.amount > 0);
    if (credited || t.name === "CRYPTOCREATEACCOUNT") return payer;
  }
  return null;
}

/** Sum of network fees the agent has paid (charged_tx_fee where the agent is payer). */
export async function feesPaidBy(account: string, afterTs?: string): Promise<{ total: number; count: number }> {
  const txs = await listTransactions(account, { order: "desc", after: afterTs, maxPages: 20 });
  let total = 0;
  let count = 0;
  for (const t of txs) {
    if (payerOf(t) !== account) continue;
    total += t.charged_tx_fee ?? 0;
    count++;
  }
  return { total, count };
}
