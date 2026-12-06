import { env } from "@/lib/config";

/**
 * Every order gets a paid Claude intake review before the builder pays anything,
 * so a public order form is a way to spend Nexora's money. This caps those reviews
 * overall per hour and per client per window. Stored orders count toward the hourly
 * cap, so it holds across restarts; the in-memory stamps cover orders still under
 * review. State lives on globalThis because route handlers and server actions can
 * load separate copies of this module.
 */
type Limits = { stamps: number[]; byClient: Map<string, number[]> };
const g = globalThis as typeof globalThis & { __nexoraIntake?: Limits };
const state: Limits = (g.__nexoraIntake ??= { stamps: [], byClient: new Map() });

const HOUR = 3_600_000;

export class IntakeLimitError extends Error {}

function since(list: number[], from: number): number[] {
  return list.filter((t) => t > from);
}

function wait(oldest: number, windowMs: number, now: number): string {
  const min = Math.max(1, Math.ceil((oldest + windowMs - now) / 60_000));
  return `${min} minute${min === 1 ? "" : "s"}`;
}

/**
 * Reserve one intake review, or throw IntakeLimitError. `stored` holds the
 * createdAt times of orders already saved. `client` identifies the caller
 * (an IP address); omit it for trusted callers.
 */
export function reserveIntake(stored: string[], client?: string, now = Date.now()): void {
  const e = env();
  state.stamps = since(state.stamps, now - HOUR);
  const saved = since(stored.map((s) => Date.parse(s)).filter(Number.isFinite), now - HOUR);
  const recent = saved.length >= state.stamps.length ? saved : state.stamps;
  if (recent.length >= e.INTAKE_MAX_PER_HOUR) {
    throw new IntakeLimitError(
      `Nexora has reviewed ${recent.length} orders in the last hour, its limit. Try again in ${wait(Math.min(...recent), HOUR, now)}.`,
    );
  }

  if (client) {
    const windowMs = e.INTAKE_CLIENT_WINDOW_MIN * 60_000;
    const mine = since(state.byClient.get(client) ?? [], now - windowMs);
    if (mine.length >= e.INTAKE_MAX_PER_CLIENT) {
      throw new IntakeLimitError(
        `You have placed ${mine.length} orders in the last ${e.INTAKE_CLIENT_WINDOW_MIN} minutes. Try again in ${wait(Math.min(...mine), windowMs, now)}.`,
      );
    }
    mine.push(now);
    state.byClient.set(client, mine);
    if (state.byClient.size > 5_000) {
      for (const [k, v] of state.byClient) if (!since(v, now - windowMs).length) state.byClient.delete(k);
    }
  }
  state.stamps.push(now);
}

/** The caller's address as the hosting proxy reports it. */
export function clientFrom(h: Headers): string | undefined {
  return (
    h.get("cf-connecting-ip") ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    undefined
  ) || undefined;
}
