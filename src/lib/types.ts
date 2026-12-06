/** Amounts are stored in tinybars (1 HBAR = 100,000,000 tinybars) to avoid float drift. */
export type Tinybar = number;

export interface HcsRef {
  topicId: string;
  sequence: number;
  txId: string;
}

export type TargetKind = "hedera-contract" | "hedera-topic" | "hedera-account" | "none";

export type RunStatus =
  | "refused" // intake refused before any payment
  | "awaiting_payment"
  | "open" // funded, rules committed, recruiting and testing
  | "closing"
  | "closed"
  | "cancelled"; // never funded, or fully refunded before opening

export interface Quote {
  pricePerReport: Tinybar;
  testerPayout: Tinybar;
  reviewPrice: Tinybar;
  reviewerPayout: Tinybar;
  total: Tinybar;
  priceMultiplier: number;
  /** AI tester passes ordered and the price of each (absent on runs ordered before AI testers existed). */
  aiTesters?: number;
  aiTesterPrice?: Tinybar;
}

export interface IntakeDecision {
  allowed: boolean;
  reasonCode: string;
  notes: string;
  by: "llm" | "rules";
}

/** The builder's answer to "was it worth it?" after delivery: willingness-to-pay evidence. */
export interface BuilderVerdict {
  rating: number; // 1-5: how useful the report was
  wouldPay: "yes" | "cheaper" | "no"; // would order again at this price / only cheaper / not at all
  note?: string; // kept in the app, not published
  at: string;
  outside: boolean; // the run was paid by an outside builder, not a team wallet
  hcs?: HcsRef;
}

export interface Run {
  id: string;
  code: string; // payment memo, e.g. NXR-7KQ2
  createdAt: string;
  status: RunStatus;
  product: { name: string; url: string; description: string };
  target: { kind: TargetKind; id?: string };
  tasks: string[];
  questions: string[];
  testersWanted: number;
  securityReview: boolean;
  quote: Quote;
  intake: IntakeDecision;
  payment?: {
    txId: string;
    payer: string;
    amount: Tinybar;
    consensusAt: string;
    slots: number;
    review: boolean;
    ai?: number; // AI tester passes the escrow covers
    outside: boolean; // false when the payer is a team wallet
  };
  rules?: { hash: string; json: string; hcs?: HcsRef };
  openedAt?: string;
  /** The day (YYYY-MM-DD, UTC) the builder chose for testing to close. */
  closesOn?: string;
  closesAt?: string;
  closedAt?: string;
  adaptive: { screeningDepth: "standard" | "deep"; priceMultiplier: number };
  // fileKind: "receipt" = a short HFS file with the report's sha256; absent on older runs, which stored the whole report.
  delivery?: { fileId?: string; hash: string; hcs?: HcsRef; markdown: string; fileKind?: "receipt" };
  refund?: { txId?: string; amount: Tinybar; to: string; status: "sent" | "failed" | "none"; error?: string };
  /** sha256 of the key given only to whoever placed the order; it gates the verdict. Absent on older runs. */
  builderKeyHash?: string;
  verdict?: BuilderVerdict;
}

export type Role = "tester" | "reviewer";

export interface ScreeningResult {
  status: "accepted" | "rejected";
  reasonCode: string;
  detail: string;
  accountCreatedAt?: string;
  fundingParent?: string;
  checks: Record<string, boolean | string | number | null>;
}

export interface Application {
  id: string;
  runId: string;
  account: string;
  role: Role;
  payoutRail: "hedera" | "base";
  evmAddress?: string;
  createdAt: string;
  screening: ScreeningResult;
  hcs?: HcsRef;
}

export interface Verification {
  status: "verified" | "not_found" | "skipped" | "error";
  txId?: string;
  consensusAt?: string;
  detail: string;
}

export interface Grade {
  score: number;
  criteria: { name: string; score: number; note: string }[];
  flags: string[];
  summary: string;
  bugs: { title: string; severity: "low" | "medium" | "high" | "critical"; steps: string }[];
  uxThemes: string[];
  securityFindings: string[];
  model: string;
  costUsd: number;
}

export interface Report {
  id: string;
  runId: string;
  applicationId: string;
  account: string;
  role: Role;
  submittedAt: string;
  interactionTxId?: string;
  answers: { question: string; answer: string }[];
  findings: string;
  status: "pending" | "processing" | "accepted" | "rejected" | "escalated";
  verification?: Verification;
  similarity?: { maxScore: number; withReportId?: string };
  grade?: Grade;
  decision?: { outcome: "accept" | "reject" | "escalate"; reasonCode: string; detail: string; hcs?: HcsRef };
  payout?: {
    rail: "hedera" | "hedera-scheduled" | "base";
    amount: Tinybar;
    txId?: string;
    scheduleId?: string;
    explorerUrl?: string;
    status: "sent" | "scheduled" | "failed";
    error?: string;
  };
}

export type LedgerKind = "seed" | "escrow_in" | "revenue" | "cost" | "refund" | "overhead";

export interface LedgerEntry {
  id: string;
  ts: string;
  runId?: string;
  kind: LedgerKind;
  category: string;
  amount: Tinybar; // always positive; kind decides the sign
  txId?: string;
  counterparty?: string;
  note: string;
  mirrored?: boolean; // true for off-Hedera costs (inference) mirrored into the ledger
  usd?: number;
  hcs?: HcsRef;
}

export interface AgentNotice {
  ts: string;
  level: "info" | "warn" | "critical";
  message: string;
  hcs?: HcsRef;
}

export interface AgentState {
  mode: "normal" | "conservative" | "shutdown";
  priceMultiplier: number;
  lastTickAt?: string;
  /** Cross-instance tick lock on the remote store: one tick at a time, expires at `until`. */
  tickLease?: { owner: string; startedAt: string; until: string };
  lastPaymentScanAt?: string;
  seenPaymentTxIds: string[];
  notices: AgentNotice[];
  /** Bloxchain event ids (data/bloxchain.json) already published to the HCS decisions topic. */
  bloxchainPublished?: Record<string, HcsRef>;
}

/** A stage of a run's workflow, in the order a builder experiences it. */
export type TrailStage =
  | "order" // builder submitted the brief
  | "intake" // policy rules + Claude review of the brief
  | "quote"
  | "escrow" // waiting for and detecting the HBAR escrow
  | "commit" // rules hashed and committed to HCS
  | "recruit" // board listing, applicants screened
  | "test" // reports received, verified, graded, decided
  | "pay" // tester payouts (Hedera or Bloxchain on Base)
  | "deliver" // final report written, stored on HFS
  | "settle"; // refund of unused escrow, P&L on HCS

/** Who or what did the work for one step. Shown as chips so builders see which system acted. */
export type TrailVia = "builder" | "tester" | "agent" | "claude" | "policy" | "mirror" | "hcs" | "hfs" | "hedera" | "bloxchain" | "operator";

export interface TrailEvent {
  id: string;
  runId: string;
  ts: string;
  endedAt?: string;
  stage: TrailStage;
  status: "active" | "done" | "failed" | "skipped" | "warn";
  title: string;
  detail?: string;
  via: TrailVia[];
  /** Report or application this step belongs to, so concurrent testers can be told apart. */
  subject?: string;
  refs?: { hcs?: HcsRef; txId?: string; fileId?: string; url?: string; account?: string; hash?: string };
  money?: { amount: Tinybar; flow: "in" | "out" | "revenue" | "refund" | "cost"; usd?: number; label?: string };
}

export interface DbShape {
  version: 1;
  runs: Run[];
  applications: Application[];
  reports: Report[];
  ledger: LedgerEntry[];
  agent: AgentState;
  /** The run workflow log: every background step the agent takes, for the live view on the run page. */
  trail?: TrailEvent[];
  /** AI tester passes: Claude reads the product's public pages in a given role and reports. */
  aiTests?: AiTest[];
}

export type AiPersona = "first_time_user" | "accessibility" | "trust_safety";

export interface AiFinding {
  title: string;
  severity: "low" | "medium" | "high" | "critical";
  where: string;
  detail: string;
  suggestion: string;
}

export interface AiTest {
  id: string;
  runId: string;
  persona: AiPersona;
  status: "queued" | "running" | "done" | "failed" | "cancelled";
  queuedAt: string;
  startedAt?: string;
  finishedAt?: string;
  pages?: string[];
  summary?: string;
  readiness?: number; // 0-100: how ready the product looks for real users, in this role
  findings?: AiFinding[];
  whatWorked?: string[];
  costUsd?: number;
  model?: string;
  error?: string;
  revenue?: Tinybar; // recognized when the pass is delivered
}
