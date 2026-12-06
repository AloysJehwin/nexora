/**
 * Shared setup for the Bloxchain scripts: env loading, clients, signers, logging, arg parsing.
 *
 * Env: .env.local first, then .env (the first file that sets a variable wins).
 *   BASE_SEPOLIA_RPC_URL     optional, default https://sepolia.base.org
 *   BLOX_OWNER_PRIVATE_KEY   human owner (supervisor) EOA: mints, signs policy, reviews refunds
 *   BLOX_AGENT_PRIVATE_KEY   Nexora agent EOA: Broadcaster + PAYOUT_AGENT
 *   BLOX_RECOVERY_ADDRESS    cold recovery address (address only, no key needed)
 *   BLOX_ACCOUNT_ADDRESS     the governed Account, set after 01-mint.ts
 * Private keys are never printed.
 */
import * as dotenv from "dotenv";
import { formatEther, type Address, type Hex } from "viem";
import {
  ENV,
  decodeFailure,
  explorerTx,
  getPublicClient,
  optionalAddress,
  optionalKey,
  requireAddress,
  requireKey,
  signerFromKey,
  type Signer,
} from "../../src/lib/bloxchain/core";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

export * from "../../src/lib/bloxchain/core";
export * from "../../src/lib/bloxchain/results";

// ---------------------------------------------------------------------------------------------
// Signers and addresses from env
// ---------------------------------------------------------------------------------------------

export function ownerSigner(): Signer {
  return signerFromKey(requireKey(ENV.ownerKey));
}

export function agentSigner(): Signer {
  return signerFromKey(requireKey(ENV.agentKey));
}

export function recoveryAddress(): Address {
  return requireAddress(ENV.recovery);
}

export function accountAddress(): Address {
  const a = optionalAddress(ENV.account);
  if (!a) throw new Error(`Missing env ${ENV.account}: run 01-mint.ts first and put the printed address in .env`);
  return a;
}

/** Which inputs are present, without revealing any secret. */
export function envSummary(): Record<string, string> {
  const keyState = (name: string) => {
    try {
      return optionalKey(name) ? "set" : "missing";
    } catch {
      return "invalid";
    }
  };
  const addrState = (name: string) => {
    try {
      return optionalAddress(name) ?? "missing";
    } catch {
      return "invalid";
    }
  };
  return {
    [ENV.ownerKey]: keyState(ENV.ownerKey),
    [ENV.agentKey]: keyState(ENV.agentKey),
    [ENV.recovery]: addrState(ENV.recovery),
    [ENV.account]: addrState(ENV.account),
  };
}

// ---------------------------------------------------------------------------------------------
// Logging
// ---------------------------------------------------------------------------------------------

export const log = {
  step: (msg: string) => console.log(`\n== ${msg}`),
  info: (msg: string) => console.log(`   ${msg}`),
  ok: (msg: string) => console.log(` + ${msg}`),
  warn: (msg: string) => console.log(` ! ${msg}`),
  tx: (label: string, hash: string) => console.log(` > ${label}: ${hash}\n   ${explorerTx(hash)}`),
};

// ---------------------------------------------------------------------------------------------
// Args
// ---------------------------------------------------------------------------------------------

export type Args = { flags: Set<string>; values: Map<string, string>; positional: string[] };

/** `--flag`, `--key=value`, `--key value` (only for keys listed in `valued`), positionals. */
export function parseArgs(argv = process.argv.slice(2), valued: string[] = []): Args {
  const flags = new Set<string>();
  const values = new Map<string, string>();
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      if (v !== undefined) values.set(k, v);
      else if (valued.includes(k) && argv[i + 1] && !argv[i + 1].startsWith("--")) values.set(k, argv[++i]);
      else flags.add(k);
    } else {
      positional.push(a);
    }
  }
  return { flags, values, positional };
}

// ---------------------------------------------------------------------------------------------
// Chain helpers
// ---------------------------------------------------------------------------------------------

export const FAUCET_HINT =
  "Get Base Sepolia ETH from a faucet (e.g. https://portal.cdp.coinbase.com/products/faucet, " +
  "https://www.alchemy.com/faucets/base-sepolia) and USDC from https://faucet.circle.com (Base Sepolia).";

/** Warn (or throw when `required`) if `who` holds less than `minEth` ETH for gas. */
export async function checkGas(who: Address, label: string, minEth: bigint, required = true): Promise<void> {
  const bal = await getPublicClient().getBalance({ address: who });
  log.info(`${label} ${who}: ${formatEther(bal)} ETH`);
  if (bal < minEth) {
    const msg = `${label} needs at least ${formatEther(minEth)} Base Sepolia ETH for gas. ${FAUCET_HINT}`;
    if (required) throw new Error(msg);
    log.warn(msg);
  }
}

export const MIN_GAS_ETH = BigInt(200_000_000_000_000); // 0.0002 ETH: plenty for a few L2 txs

export function sameAddress(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/** Run a script's main with readable, secret-free error output. */
export function run(main: () => Promise<void>): void {
  main().then(
    () => process.exit(0),
    (err: unknown) => {
      const d = decodeFailure(err);
      const named = d.errorName && d.errorName !== "Error" && d.errorName !== "Unknown";
      console.error(`\nFAILED: ${named ? `${d.errorName}: ` : ""}${d.message}`);
      process.exit(1);
    },
  );
}

export type { Address, Hex };
