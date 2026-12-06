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
}

export interface IntakeDecision {
  allowed: boolean;
  reasonCode: string;
  notes: string;
  by: "llm" | "rules";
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
    outside: boolean; // false when the payer is a team wallet
  };
  rules?: { hash: string; json: string; hcs?: HcsRef };
  openedAt?: string;
  closesAt?: string;
  closedAt?: string;
  adaptive: { screeningDepth: "standard" | "deep"; priceMultiplier: number };
  delivery?: { fileId?: string; hash: string; hcs?: HcsRef; markdown: string };
  refund?: { txId?: string; amount: Tinybar; to: string; status: "sent" | "failed" | "none"; error?: string };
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
  lastPaymentScanAt?: string;
  seenPaymentTxIds: string[];
  notices: AgentNotice[];
  /** Bloxchain event ids (data/bloxchain.json) already published to the HCS decisions topic. */
  bloxchainPublished?: Record<string, HcsRef>;
}

export interface DbShape {
  version: 1;
  runs: Run[];
  applications: Application[];
  reports: Report[];
  ledger: LedgerEntry[];
  agent: AgentState;
}
