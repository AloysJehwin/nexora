/**
 * One-time setup: creates Nexora's three HCS topics (jobs, ledger, decisions) from the agent
 * account and, if HUMAN_PUBLIC_KEY is set, a 2-of-2 treasury for escalated payouts.
 * Writes the new IDs into .env.local (and prints them). Never prints keys.
 *
 *   pnpm tsx scripts/setup-hedera.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { AccountCreateTransaction, Hbar, KeyList, PublicKey, TopicCreateTransaction } from "@hiero-ledger/sdk";
import { agent } from "../src/lib/hedera/client";
import { upsertEnvLocal } from "./lib/env-file";

async function main() {
  const { client, accountId, key } = agent();
  console.log(`Agent account: ${accountId.toString()} (${process.env.HEDERA_NETWORK ?? "testnet"})`);
  const out: Record<string, string> = {};
  for (const name of ["JOBS", "LEDGER", "DECISIONS"]) {
    if (process.env[`NEXORA_TOPIC_${name}`]) {
      console.log(`NEXORA_TOPIC_${name} already set; skipping`);
      continue;
    }
    const resp = await new TopicCreateTransaction()
      .setTopicMemo(`Nexora ${name.toLowerCase()} log`)
      .setSubmitKey(key.publicKey)
      .setAdminKey(key.publicKey)
      .execute(client);
    const receipt = await resp.getReceipt(client);
    out[`NEXORA_TOPIC_${name}`] = receipt.topicId!.toString();
  }
  if (process.env.HUMAN_PUBLIC_KEY && !process.env.NEXORA_TREASURY_ACCOUNT_ID) {
    const human = PublicKey.fromString(process.env.HUMAN_PUBLIC_KEY);
    const keys = new KeyList([key.publicKey, human], 2);
    const resp = await new AccountCreateTransaction().setKeyWithoutAlias(keys).setInitialBalance(new Hbar(0)).setAccountMemo("Nexora treasury (2-of-2)").execute(client);
    const receipt = await resp.getReceipt(client);
    out.NEXORA_TREASURY_ACCOUNT_ID = receipt.accountId!.toString();
  }
  if (Object.keys(out).length) upsertEnvLocal(out);
  console.log(Object.keys(out).length ? "\nWritten to .env.local:\n" : "\nNothing new to create.");
  for (const [k, v] of Object.entries(out)) console.log(`${k}=${v}`);
  client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
