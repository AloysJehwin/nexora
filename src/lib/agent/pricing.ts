import { env } from "../config";
import { hbar } from "../money";
import type { DbShape, Quote, Run, Tinybar } from "../types";

/** Quote a run. The global multiplier rises when runway is short (adaptive pricing). */
export function quoteFor(testers: number, securityReview: boolean, multiplier: number, aiTesters = 0): Quote {
  const e = env();
  const pricePerReport = hbar(e.PRICE_PER_REPORT_HBAR * multiplier);
  const reviewPrice = securityReview ? hbar(e.REVIEW_PRICE_HBAR * multiplier) : 0;
  const aiTesterPrice = hbar(e.AI_TESTER_PRICE_HBAR * multiplier);
  return {
    pricePerReport,
    testerPayout: hbar(e.TESTER_PAYOUT_HBAR),
    reviewPrice,
    reviewerPayout: securityReview ? hbar(e.REVIEWER_PAYOUT_HBAR) : 0,
    total: pricePerReport * testers + reviewPrice + aiTesterPrice * aiTesters,
    priceMultiplier: multiplier,
    aiTesters,
    aiTesterPrice,
  };
}

/** Price charged to the builder for one accepted tester report, after run-level adaptation. */
export function currentReportPrice(run: Run): Tinybar {
  return Math.round(run.quote.pricePerReport * run.adaptive.priceMultiplier);
}

/** Escrow received for a run minus revenue recognized and refunds sent. */
export function escrowRemaining(db: DbShape, runId: string): Tinybar {
  let held = 0;
  for (const l of db.ledger) {
    if (l.runId !== runId) continue;
    if (l.kind === "escrow_in") held += l.amount;
    if (l.kind === "revenue" || l.kind === "refund") held -= l.amount;
  }
  return held;
}

/**
 * What the escrowed amount pays for, in this order: AI tester passes (they start at once), the
 * security review, then human tester places.
 */
export function slotsFor(run: Run, paid: Tinybar): { slots: number; review: boolean; ai: number } {
  let remaining = paid;
  let review = false;
  const aiPrice = run.quote.aiTesterPrice ?? 0;
  const ai = aiPrice > 0 ? Math.min(run.quote.aiTesters ?? 0, Math.floor(remaining / aiPrice)) : 0;
  remaining -= ai * aiPrice;
  if (run.securityReview && remaining >= run.quote.reviewPrice + run.quote.pricePerReport) {
    review = true;
    remaining -= run.quote.reviewPrice;
  }
  const slots = Math.min(run.testersWanted, Math.floor(remaining / run.quote.pricePerReport));
  return { slots, review, ai };
}
