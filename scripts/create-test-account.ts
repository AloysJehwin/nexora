/**
 * Create a team-owned Hedera test account, funded by the Nexora agent, for internal testing.
 *
 *   pnpm tsx scripts/create-test-account.ts BUILDER 20
 *
 * Writes TEST_<LABEL>_ACCOUNT_ID and TEST_<LABEL>_PRIVATE_KEY into .env.local and adds the account to
 * TEAM_ACCOUNTS, so Nexora never counts its payments as outside revenue and screening rejects it as a
 * tester (team wallet, funded by the agent). Prints the account ID only.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { AccountCreateTransaction, Hbar, PrivateKey } from "@hiero-ledger/sdk";
import { agent } from "../src/lib/hedera/client";
import { readEnvLocal, upsertEnvLocal } from "./lib/env-file";

async function main() {
  const label = (process.argv[2] ?? "").toUpperCase();
  const hbar = Number(process.argv[3] ?? "10");
  if (!/^[A-Z0-9_]+$/.test(label) || !(hbar > 0)) throw new Error("Usage: tsx scripts/create-test-account.ts <LABEL> <hbar>");
  const cur = readEnvLocal();
  const existing = cur[`TEST_${label}_ACCOUNT_ID`];
  if (existing) {
    console.log(`TEST_${label}_ACCOUNT_ID already set: ${existing}`);
    return;
  }
  const { client } = agent();
  const key = PrivateKey.generateECDSA();
  const resp = await new AccountCreateTransaction()
    .setECDSAKeyWithAlias(key)
    .setInitialBalance(new Hbar(hbar))
    .setAccountMemo(`Nexora team test account (${label.toLowerCase()})`)
    .execute(client);
  const receipt = await resp.getReceipt(client);
  const id = receipt.accountId!.toString();
  const team = new Set((cur.TEAM_ACCOUNTS ?? "").split(",").map((s) => s.trim()).filter(Boolean));
  team.add(id);
  upsertEnvLocal({
    [`TEST_${label}_ACCOUNT_ID`]: id,
    [`TEST_${label}_PRIVATE_KEY`]: `0x${key.toStringRaw()}`,
    TEAM_ACCOUNTS: [...team].join(","),
  });
  console.log(`Created ${id} with ${hbar} HBAR (team wallet, added to TEAM_ACCOUNTS).`);
  client.close();
}

main().catch((err) => {
  console.error((err as Error).message);
  process.exit(1);
});
