import { after } from "next/server";
import { env } from "../config";
import { remoteStore } from "../store";
import type { DbShape } from "../types";

/** Page loads on Vercel trigger at most one agent tick per this interval, across all instances. */
export const LAZY_TICK_MS = 15_000;
/** With nothing to do (no live runs, reports or unhandled payments), a full pass at most this often. */
export const IDLE_FULL_TICK_MS = 20 * 60_000;

const g = globalThis as unknown as { __nexoraKick?: boolean; __nexoraKickAt?: number };

/**
 * On Vercel there is no long-lived worker. Instead, a page that reads the db schedules a tick
 * to run after its response is sent. The db snapshot the page already read gives a cheap first
 * filter; `tick({ minIntervalMs })` re-checks under the cross-instance lease, so concurrent
 * page loads on many instances still produce one tick per interval.
 */
export function kickAgent(db: DbShape): void {
  if (!process.env.VERCEL || !remoteStore() || process.env.NEXT_PHASE === "phase-production-build") return;
  if (!env().WORKER_ENABLED || g.__nexoraKick) return;
  const now = Date.now();
  if (g.__nexoraKickAt && now - g.__nexoraKickAt < LAZY_TICK_MS) return;
  const lease = db.agent.tickLease;
  if (lease && (new Date(lease.until).getTime() > now || now - new Date(lease.startedAt).getTime() < LAZY_TICK_MS)) return;
  g.__nexoraKick = true;
  g.__nexoraKickAt = now;
  try {
    after(async () => {
      try {
        const { tick } = await import("./runs");
        await tick({ minIntervalMs: LAZY_TICK_MS, idleFullTickMs: IDLE_FULL_TICK_MS });
      } catch (err) {
        console.error("[nexora] lazy tick failed:", (err as Error).message);
      } finally {
        g.__nexoraKick = false;
      }
    });
  } catch (err) {
    g.__nexoraKick = false;
    console.error("[nexora] could not schedule lazy tick:", (err as Error).message);
  }
}
