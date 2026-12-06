/**
 * Prepare .env.local for a fresh testnet setup. Safe to run again: it only fills what is missing.
 *
 *   pnpm tsx scripts/init-env.ts
 *
 * 1. Generates any missing keys straight into .env.local (mode 600):
 *    - NEXORA_PRIVATE_KEY      ECDSA key for the Nexora agent's Hedera account
 *    - ADMIN_TOKEN             random operator token
 *    - BLOX_OWNER_PRIVATE_KEY, BLOX_AGENT_PRIVATE_KEY, BLOX_RECOVERY_PRIVATE_KEY (+ BLOX_RECOVERY_ADDRESS)
 * 2. If NEXORA_ACCOUNT_ID is empty, looks up the agent key's EVM alias on the Mirror Node. Once the
 *    alias has received HBAR (faucet), Hedera has created the account and its ID is written in.
 *
 * Prints only public values (addresses, account IDs). Private keys are never printed.
 */
import { randomBytes } from "node:crypto";
import { PrivateKey } from "@hiero-ledger/sdk";
import { generatePrivateKey, privateKeyToAddress } from "viem/accounts";
import { readEnvLocal, upsertEnvLocal } from "./lib/env-file";
import { parsePrivateKey } from "../src/lib/hedera/client";

async function main() {
  const cur = readEnvLocal();
  const set: Record<string, string> = {};

  if (!cur.NEXORA_PRIVATE_KEY) set.NEXORA_PRIVATE_KEY = `0x${PrivateKey.generateECDSA().toStringRaw()}`;
  if (!cur.ADMIN_TOKEN) set.ADMIN_TOKEN = randomBytes(24).toString("base64url");
  if (!cur.HEDERA_NETWORK) set.HEDERA_NETWORK = "testnet";
  if (!cur.BLOX_OWNER_PRIVATE_KEY) set.BLOX_OWNER_PRIVATE_KEY = generatePrivateKey();
  if (!cur.BLOX_AGENT_PRIVATE_KEY) set.BLOX_AGENT_PRIVATE_KEY = generatePrivateKey();
  if (!cur.BLOX_RECOVERY_PRIVATE_KEY && !cur.BLOX_RECOVERY_ADDRESS) set.BLOX_RECOVERY_PRIVATE_KEY = generatePrivateKey();
  const recoveryKey = (set.BLOX_RECOVERY_PRIVATE_KEY ?? cur.BLOX_RECOVERY_PRIVATE_KEY) as `0x${string}` | undefined;
  if (!cur.BLOX_RECOVERY_ADDRESS && recoveryKey) set.BLOX_RECOVERY_ADDRESS = privateKeyToAddress(recoveryKey);

  const all = { ...cur, ...set };
  const hederaKey = parsePrivateKey(all.NEXORA_PRIVATE_KEY);
  const alias = `0x${hederaKey.publicKey.toEvmAddress()}`;

  if (!all.NEXORA_ACCOUNT_ID) {
    const network = all.HEDERA_NETWORK === "mainnet" ? "mainnet-public" : "testnet";
    const res = await fetch(`https://${network}.mirrornode.hedera.com/api/v1/accounts/${alias}`);
    if (res.ok) {
      const acct = (await res.json()) as { account?: string };
      if (acct.account) set.NEXORA_ACCOUNT_ID = acct.account;
    }
  }

  if (Object.keys(set).length) upsertEnvLocal(set);
  const generated = Object.keys(set).filter((k) => /KEY|TOKEN/.test(k));
  const final = { ...all, ...set };

  console.log(generated.length ? `Generated into .env.local: ${generated.join(", ")}` : "No new keys needed.");
  console.log("\nPublic values:");
  console.log(`  Hedera agent EVM alias   ${alias}`);
  console.log(`  Hedera agent account     ${final.NEXORA_ACCOUNT_ID || "not created yet (fund the alias above from the faucet)"}`);
  console.log(`  Base Sepolia owner       ${privateKeyToAddress(final.BLOX_OWNER_PRIVATE_KEY as `0x${string}`)}`);
  console.log(`  Base Sepolia agent       ${privateKeyToAddress(final.BLOX_AGENT_PRIVATE_KEY as `0x${string}`)}`);
  console.log(`  Base Sepolia recovery    ${final.BLOX_RECOVERY_ADDRESS}`);
}

main().catch((err) => {
  console.error((err as Error).message);
  process.exit(1);
});
