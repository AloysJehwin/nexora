import { mirrorBase } from "../config";
import { normalizeTxId } from "../hedera/client";
import { getAccount, getTransaction, isoToTs, listTransactions, payerOf, tsToIso, type MirrorTx } from "../hedera/mirror";
import type { Run, Verification } from "../types";

/**
 * Prove the tester really used the product: a successful transaction from the tester's own
 * account that touched the run's target after the run opened. Report text is never trusted
 * for this; only the Mirror Node is.
 */

function longZeroAddress(account: string): string {
  const num = BigInt(account.split(".")[2]);
  return `0x${num.toString(16).padStart(40, "0")}`;
}

function touchesTarget(tx: MirrorTx, run: Run, tester: string): boolean {
  if (tx.result !== "SUCCESS" || payerOf(tx) !== tester) return false;
  const id = run.target.id;
  switch (run.target.kind) {
    case "hedera-contract":
      return tx.entity_id === id && (tx.name === "CONTRACTCALL" || tx.name === "ETHEREUMTRANSACTION");
    case "hedera-topic":
      return tx.entity_id === id && tx.name === "CONSENSUSSUBMITMESSAGE";
    case "hedera-account":
      return (tx.transfers ?? []).some((t) => t.account === id && t.amount > 0);
    default:
      return false;
  }
}

/** EVM wallets (MetaMask via the JSON-RPC relay) pay through a relay account, so match by sender address. */
async function contractCallFromEvm(run: Run, tester: string, afterTs: string): Promise<Verification | null> {
  const info = await getAccount(tester);
  const addrs = new Set([longZeroAddress(tester)]);
  if (info?.evm_address) addrs.add(info.evm_address.toLowerCase());
  const url = `${mirrorBase()}/api/v1/contracts/${encodeURIComponent(run.target.id!)}/results?timestamp=gt:${afterTs}&limit=100&order=asc`;
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (!res.ok) return null;
  const body = (await res.json()) as { results?: { from: string; timestamp: string; hash: string; result?: string; status?: string }[] };
  const hit = (body.results ?? []).find((r) => addrs.has(r.from?.toLowerCase()) && (r.result ?? "SUCCESS") === "SUCCESS");
  if (!hit) return null;
  return {
    status: "verified",
    txId: hit.hash,
    consensusAt: tsToIso(hit.timestamp),
    detail: `EVM call from ${hit.from} to ${run.target.id} after the run opened.`,
  };
}

export async function verifyUsage(run: Run, tester: string, claimedTxId?: string): Promise<Verification> {
  if (run.target.kind === "none" || !run.target.id) {
    return { status: "skipped", detail: "This run has no on-chain target; usage is judged from the report only." };
  }
  if (!run.openedAt) return { status: "error", detail: "Run has no open time." };
  const afterTs = isoToTs(run.openedAt);
  try {
    if (claimedTxId) {
      const tx = await getTransaction(normalizeTxId(claimedTxId));
      if (tx && tx.consensus_timestamp > afterTs && touchesTarget(tx, run, tester)) {
        return { status: "verified", txId: tx.transaction_id, consensusAt: tsToIso(tx.consensus_timestamp), detail: `${tx.name} on ${run.target.id}.` };
      }
    }
    const txs = await listTransactions(tester, { order: "asc", after: afterTs, maxPages: 5 });
    const hit = txs.find((t) => touchesTarget(t, run, tester));
    if (hit) {
      return { status: "verified", txId: hit.transaction_id, consensusAt: tsToIso(hit.consensus_timestamp), detail: `${hit.name} on ${run.target.id}.` };
    }
    if (run.target.kind === "hedera-contract") {
      const evm = await contractCallFromEvm(run, tester, afterTs);
      if (evm) return evm;
    }
    return {
      status: "not_found",
      detail: `No successful transaction from ${tester} touching ${run.target.id} after the run opened.`,
    };
  } catch (err) {
    return { status: "error", detail: `Mirror Node check failed: ${(err as Error).message}` };
  }
}
