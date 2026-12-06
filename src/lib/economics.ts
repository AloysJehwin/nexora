/**
 * Unit economics of a Nexora run. Pure functions with no server imports, so the business page
 * and its client-side calculator compute the same numbers. Amounts are in HBAR (not tinybars).
 */

export interface Prices {
  pricePerReport: number;
  testerPayout: number;
  reviewPrice: number;
  reviewerPayout: number;
  hbarUsd: number;
}

/** Per-use costs in USD. Claude costs come from Nexora's own ledger when it has them. */
export interface UnitCosts {
  gradeUsd: number; // one Claude grading call (every graded report, accepted or not)
  intakeUsd: number; // one Claude intake review per order
  synthUsd: number; // one Claude final-report call per run
  hcsUsd: number; // one HCS message (Hedera fee schedule)
  transferUsd: number; // one HBAR transfer
  fileUsd: number; // HFS file create + one append for the final report
}

export interface RunShape {
  testers: number; // paid tester places, all filled
  gradedPerPlace: number; // reports graded per paid place (1.25 = one in five rejected)
  review: boolean;
}

export interface RunProjection {
  billings: number;
  revenue: number;
  payouts: number;
  gross: number;
  claude: number;
  claudeUsd: number;
  hedera: number;
  hederaUsd: number;
  net: number;
  netPct: number;
  graded: number;
  rejected: number;
  applicants: number;
  hcsMessages: number;
  transfers: number;
}

export function projectRun(p: Prices, c: UnitCosts, r: RunShape): RunProjection {
  const accepted = r.testers + (r.review ? 1 : 0);
  const graded = Math.max(r.testers, Math.round(r.testers * r.gradedPerPlace)) + (r.review ? 1 : 0);
  const applicants = Math.ceil(graded * 1.3); // some applicants never submit, some fail screening
  const revenue = r.testers * p.pricePerReport + (r.review ? p.reviewPrice : 0);
  const payouts = r.testers * p.testerPayout + (r.review ? p.reviewerPayout : 0);
  const claudeUsd = c.intakeUsd + graded * c.gradeUsd + c.synthUsd;
  // HCS: intake, rules, escrow, delivery, P&L and inference ledger lines per run; one screening per
  // applicant; a decision and an inference line per graded report; revenue and payout lines per accepted one.
  const hcsMessages = 7 + applicants + graded * 2 + accepted * 2;
  const transfers = accepted;
  const hederaUsd = hcsMessages * c.hcsUsd + transfers * c.transferUsd + c.fileUsd;
  const claude = claudeUsd / p.hbarUsd;
  const hedera = hederaUsd / p.hbarUsd;
  const gross = revenue - payouts;
  const net = gross - claude - hedera;
  return {
    billings: revenue,
    revenue,
    payouts,
    gross,
    claude,
    claudeUsd,
    hedera,
    hederaUsd,
    net,
    netPct: revenue > 0 ? net / revenue : 0,
    graded,
    rejected: graded - accepted,
    applicants,
    hcsMessages,
    transfers,
  };
}

/** Hedera mainnet list prices in USD (docs.hedera.com/networks/fees, Jan 2026 HCS update). */
export const HEDERA_LIST_USD = {
  hcsMessage: 0.0008,
  cryptoTransfer: 0.0001,
  fileCreate: 0.05,
  fileAppend: 0.05,
  scheduleCreate: 0.01,
} as const;
