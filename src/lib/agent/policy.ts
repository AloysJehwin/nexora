import { env } from "../config";
import { hbar } from "../money";
import type { Application, DbShape, Report, Run, Tinybar } from "../types";
import { currentReportPrice, escrowRemaining } from "./pricing";

/**
 * The policy engine. The LLM only proposes a grade; this deterministic code decides whether
 * money moves. Rules run in a fixed order and the first failing rule gives the reason code.
 */

export const MACHINE_FLAGS = ["machine_filler", "off_topic", "prompt_injection"] as const;

export interface PayoutDecision {
  outcome: "accept" | "reject" | "escalate";
  reasonCode: string;
  detail: string;
  payee?: string;
  payout: Tinybar;
  revenue: Tinybar;
}

export function decidePayout(db: DbShape, run: Run, app: Application, report: Report): PayoutDecision {
  const e = env();
  const no = (reasonCode: string, detail: string): PayoutDecision => ({ outcome: "reject", reasonCode, detail, payout: 0, revenue: 0 });

  if (run.status !== "open" && run.status !== "closing") return no("run_not_open", "The run is not open.");
  if (app.screening.status !== "accepted") return no("not_screened", "The applicant did not pass screening.");
  // The payee always comes from the screened application, never from report text.
  if (report.account !== app.account) return no("payee_mismatch", "Report account differs from the screened applicant.");

  const priorPaid = db.reports.some(
    (r) => r.runId === run.id && r.id !== report.id && r.account === report.account && r.status === "accepted",
  );
  if (priorPaid) return no("duplicate_payee", "This account has already been paid on this run.");

  if (run.target.kind !== "none") {
    if (report.verification?.status !== "verified") {
      return no("no_onchain_usage", report.verification?.detail ?? "No on-chain interaction with the product was found.");
    }
  }

  if ((report.similarity?.maxScore ?? 0) >= e.DUPLICATE_SIMILARITY) {
    return no("duplicate_report", `Report is ${(report.similarity!.maxScore * 100).toFixed(0)}% similar to ${report.similarity!.withReportId}.`);
  }

  const grade = report.grade;
  if (!grade) return no("not_graded", "The report could not be graded.");
  const badFlag = grade.flags.find((f) => (MACHINE_FLAGS as readonly string[]).includes(f));
  if (badFlag) return no(badFlag, `Grader flagged the report: ${badFlag}.`);
  if (grade.score < e.MIN_REPORT_SCORE) return no("low_quality", `Score ${grade.score} is below the committed minimum of ${e.MIN_REPORT_SCORE}.`);

  const acceptedSameRole = db.reports.filter((r) => r.runId === run.id && r.role === report.role && r.status === "accepted").length;
  const capacity = report.role === "reviewer" ? (run.payment?.review ? 1 : 0) : run.payment?.slots ?? 0;
  if (acceptedSameRole >= capacity) return no("run_full", "All paid places on this run are filled.");

  const revenue = report.role === "reviewer" ? run.quote.reviewPrice : currentReportPrice(run);
  const payout = report.role === "reviewer" ? run.quote.reviewerPayout : run.quote.testerPayout;
  if (escrowRemaining(db, run.id) < revenue) return no("escrow_exhausted", "Not enough escrow left to pay for this report.");

  if (payout > hbar(e.PAYOUT_CAP_HBAR)) {
    return {
      outcome: "escalate",
      reasonCode: "over_cap",
      detail: `Payout exceeds the ${e.PAYOUT_CAP_HBAR} HBAR hot-wallet cap; scheduled for human co-signature.`,
      payee: app.account,
      payout,
      revenue,
    };
  }
  return { outcome: "accept", reasonCode: "accepted", detail: `Score ${grade.score}.`, payee: app.account, payout, revenue };
}

/** Refunds may only go back to the account that paid the escrow. */
export function refundTarget(run: Run): string | null {
  return run.payment?.payer ?? null;
}
