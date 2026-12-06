import { Hbar, ScheduleCreateTransaction, Status, TransferTransaction } from "@hiero-ledger/sdk";
import { env } from "../config";
import type { Tinybar } from "../types";
import { agent, txIdToMirror } from "./client";

export interface TransferResult {
  txId: string;
  status: string;
}

/** Send HBAR from the agent's own account. Memo is public; never put personal data in it. */
export async function sendHbar(to: string, amount: Tinybar, memo: string): Promise<TransferResult> {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error(`invalid amount ${amount}`);
  const { client, accountId } = agent();
  const tx = new TransferTransaction()
    .addHbarTransfer(accountId, Hbar.fromTinybars(-amount))
    .addHbarTransfer(to, Hbar.fromTinybars(amount))
    .setTransactionMemo(memo.slice(0, 100));
  const response = await tx.execute(client);
  const receipt = await response.getReceipt(client);
  if (receipt.status !== Status.Success) throw new Error(`transfer failed: ${receipt.status.toString()}`);
  return { txId: txIdToMirror(response.transactionId), status: receipt.status.toString() };
}

/**
 * Payouts above the cap are not sent from the hot wallet. Instead the agent schedules a
 * transfer from the 2-of-2 treasury (agent key + human key). The agent's signature counts as
 * one of two, so the transfer executes only after a human co-signs with ScheduleSign.
 */
export async function scheduleTreasuryPayout(
  to: string,
  amount: Tinybar,
  memo: string,
): Promise<{ scheduleId: string; txId: string }> {
  const treasury = env().NEXORA_TREASURY_ACCOUNT_ID;
  if (!treasury) throw new Error("no treasury configured for escalated payouts");
  const { client } = agent();
  const inner = new TransferTransaction()
    .addHbarTransfer(treasury, Hbar.fromTinybars(-amount))
    .addHbarTransfer(to, Hbar.fromTinybars(amount))
    .setTransactionMemo(memo.slice(0, 100));
  const response = await new ScheduleCreateTransaction()
    .setScheduledTransaction(inner)
    .setScheduleMemo(memo.slice(0, 100))
    .execute(client);
  const receipt = await response.getReceipt(client);
  if (!receipt.scheduleId) throw new Error("schedule create returned no schedule id");
  return { scheduleId: receipt.scheduleId.toString(), txId: txIdToMirror(response.transactionId) };
}
