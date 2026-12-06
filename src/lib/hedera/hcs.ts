import { TopicMessageSubmitTransaction } from "@hiero-ledger/sdk";
import { env, topicsConfigured } from "../config";
import type { HcsRef } from "../types";
import { agent, txIdToMirror } from "./client";

export type TopicName = "jobs" | "ledger" | "decisions";

function topicId(name: TopicName): string | undefined {
  const e = env();
  return name === "jobs" ? e.NEXORA_TOPIC_JOBS : name === "ledger" ? e.NEXORA_TOPIC_LEDGER : e.NEXORA_TOPIC_DECISIONS;
}

/**
 * Publish a compact JSON message to one of Nexora's HCS topics. Every message carries
 * `v` (schema version), `t` (type) and the agent account, so the topic can be audited alone.
 * Returns null (and logs) if topics are not configured, so local development still works.
 */
export async function publish(name: TopicName, type: string, body: Record<string, unknown>): Promise<HcsRef | null> {
  const id = topicId(name);
  if (!topicsConfigured() || !id) {
    console.warn(`[hcs] topic ${name} not configured; skipped ${type}`);
    return null;
  }
  const { client, accountId } = agent();
  const message = JSON.stringify({ v: 1, t: type, agent: accountId.toString(), ts: new Date().toISOString(), ...body });
  const tx = new TopicMessageSubmitTransaction().setTopicId(id).setMessage(message).setMaxChunks(20);
  const response = await tx.execute(client);
  const receipt = await response.getReceipt(client);
  return {
    topicId: id,
    sequence: Number(receipt.topicSequenceNumber?.toString() ?? 0),
    txId: txIdToMirror(response.transactionId),
  };
}

/** Never let an audit-log failure crash a payout path; record the error instead. */
export async function publishSafe(name: TopicName, type: string, body: Record<string, unknown>): Promise<HcsRef | undefined> {
  try {
    return (await publish(name, type, body)) ?? undefined;
  } catch (err) {
    console.error(`[hcs] failed to publish ${type} to ${name}:`, (err as Error).message);
    return undefined;
  }
}
