import { env } from "../config";
import { exchangeRateUsd } from "../hedera/mirror";

/**
 * HBAR/USD for turning off-chain USD costs (Claude inference) into HBAR ledger lines and for USDC
 * payouts. Read from the network's exchange-rate file on the Mirror Node, cached for ten minutes;
 * HBAR_USD in the environment is only a fallback when the Mirror Node cannot be reached.
 */

let cache: { at: number; rate: number } | null = null;

export async function hbarUsd(): Promise<{ rate: number; source: "network" | "config" }> {
  if (cache && Date.now() - cache.at < 10 * 60_000) return { rate: cache.rate, source: "network" };
  try {
    const rate = await exchangeRateUsd();
    if (rate && rate > 0) {
      cache = { at: Date.now(), rate };
      return { rate, source: "network" };
    }
  } catch (err) {
    console.error("[fx] exchange rate unavailable:", (err as Error).message);
  }
  return cache ? { rate: cache.rate, source: "network" } : { rate: env().HBAR_USD, source: "config" };
}
