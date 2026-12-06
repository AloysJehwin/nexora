import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { publishSafe } from "../hedera/hcs";
import { mutate, readDb } from "../store";
import type { BuilderVerdict, Run } from "../types";
import { trail } from "./trail";

/**
 * After delivery the agent asks the builder one question: was it worth it? The answers are
 * Nexora's willingness-to-pay evidence, so only whoever placed the order may answer, once.
 * Placing an order hands out a builder key (a cookie for the order form, a field for the API);
 * the run stores only its sha256. Rating and answer go to HCS; the free-text note stays here.
 */

const hash = (key: string) => createHash("sha256").update(`nexora-builder|${key}`).digest("hex");

export function newBuilderKey(): { key: string; hash: string } {
  const key = randomBytes(18).toString("base64url");
  return { key, hash: hash(key) };
}

export function builderKeyMatches(run: Pick<Run, "builderKeyHash">, key: string | undefined): boolean {
  if (!run.builderKeyHash || !key) return false;
  const a = Buffer.from(hash(key), "hex");
  const b = Buffer.from(run.builderKeyHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Cookie that carries the builder key for one run, scoped to that run's pages. */
export const builderCookie = (runId: string) => `nx_b_${runId}`;

export const VerdictInput = z.object({
  runId: z.string().min(1),
  key: z.string().min(1, "Only the browser or API client that placed this order can answer."),
  rating: z.coerce.number().int().min(1).max(5),
  wouldPay: z.enum(["yes", "cheaper", "no"]),
  note: z.string().trim().max(600).optional(),
});

const ANSWER: Record<BuilderVerdict["wouldPay"], string> = {
  yes: "would order again at this price",
  cheaper: "would order again only if cheaper",
  no: "would not order again",
};

export function verdictLine(v: Pick<BuilderVerdict, "rating" | "wouldPay">): string {
  return `${v.rating}/5, ${ANSWER[v.wouldPay]}`;
}

export async function recordVerdict(raw: unknown): Promise<BuilderVerdict> {
  const input = VerdictInput.parse(raw);
  const run = (await readDb()).runs.find((r) => r.id === input.runId);
  if (!run) throw new Error("Run not found.");
  if (!run.delivery) throw new Error("The report has not been delivered yet.");
  if (!builderKeyMatches(run, input.key)) throw new Error("Only the browser or API client that placed this order can answer.");
  if (run.verdict) throw new Error("This order already has the builder's answer.");

  const verdict: BuilderVerdict = {
    rating: input.rating,
    wouldPay: input.wouldPay,
    note: input.note || undefined,
    at: new Date().toISOString(),
    outside: run.payment?.outside ?? false,
  };
  let first = false;
  await mutate((d) => {
    const r = d.runs.find((x) => x.id === run.id);
    if (r && !r.verdict) {
      r.verdict = verdict;
      first = true;
    }
  });
  if (!first) throw new Error("This order already has the builder's answer.");

  const hcs = await publishSafe("decisions", "run.verdict", {
    run: run.id,
    rating: verdict.rating,
    would_pay: verdict.wouldPay,
    outside: verdict.outside,
  });
  if (hcs) {
    await mutate((d) => {
      const r = d.runs.find((x) => x.id === run.id);
      if (r?.verdict) r.verdict.hcs = hcs;
    });
  }
  await trail(run.id, {
    stage: "settle",
    title: `Builder's verdict: ${verdictLine(verdict)}`,
    detail: `${verdict.outside ? "An outside builder" : "A team wallet (internal run)"} answered after delivery. ${hcs ? "Rating and answer are on HCS; the note stays in the app." : "HCS was unavailable, so it is recorded in the app only."}`,
    via: hcs ? ["builder", "hcs"] : ["builder"],
    refs: { hcs },
  });
  return { ...verdict, hcs };
}
