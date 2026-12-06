import { agentConfigured, env } from "../config";
import { tick } from "./runs";

const g = globalThis as unknown as { __nexoraWorker?: NodeJS.Timeout };

/** Background loop: detect escrow payments, process reports, close expired runs, adapt prices. */
export function startWorker(): void {
  const e = env();
  if (!e.WORKER_ENABLED || g.__nexoraWorker) return;
  // Serverless instances freeze between requests: on Vercel the loop runs from the cron
  // route and a throttled tick after page loads (see ./kick.ts), not from a timer.
  if (process.env.VERCEL) {
    console.log("[nexora] on Vercel: interval worker off; ticks come from cron and page loads");
    return;
  }
  if (!agentConfigured()) {
    console.warn("[nexora] agent account not configured; worker not started");
    return;
  }
  console.log(`[nexora] worker started (every ${e.WORKER_INTERVAL_MS} ms)`);
  g.__nexoraWorker = setInterval(() => {
    tick().catch((err) => console.error("[nexora] tick failed:", err));
  }, e.WORKER_INTERVAL_MS);
}
