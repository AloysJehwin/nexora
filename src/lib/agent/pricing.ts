import { env } from "../config";
import { hbar } from "../money";
import type { DbShape, Quote, Run, Tinybar } from "../types";

/** Quote a run. The global multiplier rises when runway is short (adaptive pricing). */
export function quoteFor(testers: number, securityReview: boolean, multiplier: number): Quote {
  const e = env();
  const pricePerReport = hbar(e.PRICE_PER_REPORT_HBAR * multiplier);
  const reviewPrice = securityReview ? hbar(e.REVIEW_PRICE_HBAR * multiplier) : 0;
  return {
    pricePerReport,
    testerPayout: hbar(e.TESTER_PAYOUT_HBAR),
    reviewPrice,
    reviewerPayout: securityReview ? hbar(e.REVIEWER_PAYOUT_HBAR) : 0,
    total: pricePerReport * testers + reviewPrice,
    priceMultiplier: multiplier,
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

/** How many tester slots and whether the review is funded, given the escrowed amount. */
export function slotsFor(run: Run, paid: Tinybar): { slots: number; review: boolean } {
  let remaining = paid;
  let review = false;
  if (run.securityReview && remaining >= run.quote.reviewPrice + run.quote.pricePerReport) {
    review = true;
    remaining -= run.quote.reviewPrice;
  }
  const slots = Math.min(run.testersWanted, Math.floor(remaining / run.quote.pricePerReport));
  return { slots, review };
}
