import { z } from "zod";

/**
 * All runtime configuration for Nexora, read from environment variables.
 * Secrets (private keys, API keys) are only ever read here and never logged.
 */

const csv = z
  .string()
  .optional()
  .transform((v) =>
    (v ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );

const num = (def: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? def : Number(v)))
    .pipe(z.number().finite());

const bool = (def: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? def : v === "true" || v === "1"));

const EnvSchema = z.object({
  HEDERA_NETWORK: z.enum(["testnet", "mainnet"]).default("testnet"),
  NEXORA_ACCOUNT_ID: z.string().optional(),
  NEXORA_PRIVATE_KEY: z.string().optional(),
  NEXORA_TOPIC_JOBS: z.string().optional(),
  NEXORA_TOPIC_LEDGER: z.string().optional(),
  NEXORA_TOPIC_DECISIONS: z.string().optional(),
  // Optional 2-of-2 treasury (agent key + human key) for payouts above the cap.
  NEXORA_TREASURY_ACCOUNT_ID: z.string().optional(),
  MIRROR_NODE_URL: z.string().optional(),

  ANTHROPIC_API_KEY: z.string().optional(),
  NEXORA_MODEL: z.string().default("claude-opus-5-5"),

  PUBLIC_BASE_URL: z.string().default("http://localhost:3000"),
  ADMIN_TOKEN: z.string().optional(),
  // Read-only dashboard access (for demos and judges). Leave unset to allow only the operator token.
  VIEWER_TOKEN: z.string().optional(),

  // Wallets that belong to the team. Payments from them are never counted as outside revenue,
  // and testers funded by them are rejected.
  TEAM_ACCOUNTS: csv,
  // Accounts that fund many unrelated users (faucets, portal operators). Not used for clustering.
  NEUTRAL_FUNDERS: csv,

  PRICE_PER_REPORT_HBAR: num(4),
  TESTER_PAYOUT_HBAR: num(2.5),
  REVIEW_PRICE_HBAR: num(15),
  REVIEWER_PAYOUT_HBAR: num(10),
  AI_TESTER_PRICE_HBAR: num(6),
  AI_TESTER_MAX_PAGES: num(2),
  // AI testers read pages and write one report: a mid-size model keeps each pass well under its price.
  AI_TESTER_MODEL: z.string().default("claude-sonnet-5-5"),
  AI_TESTER_PAGE_TOKENS: num(12000),
  // Each order gets a paid Claude intake review before payment: cap them so a public form can't drain the budget.
  INTAKE_MAX_PER_HOUR: num(12),
  INTAKE_MAX_PER_CLIENT: num(3),
  INTAKE_CLIENT_WINDOW_MIN: num(10),
  PAYOUT_CAP_HBAR: num(8),
  MIN_REPORT_SCORE: num(60),
  MAX_TESTERS_PER_RUN: num(25),
  RUN_DURATION_HOURS: num(24),
  REJECT_ACCOUNTS_CREATED_AFTER_RUN: bool(true),
  CLUSTER_LIMIT: num(2),
  DUPLICATE_SIMILARITY: num(0.6),

  // Adaptive rules
  FIXED_COST_PER_DAY_HBAR: num(2),
  RUNWAY_WARN_DAYS: num(7),
  RUNWAY_FLOOR_DAYS: num(2),
  REJECTION_RATE_THRESHOLD: num(0.5),
  PRICE_STEP: num(0.25),

  // Display / conversion rate used only to mirror off-chain USD costs (inference) into HBAR.
  HBAR_USD: num(0.2),

  WORKER_INTERVAL_MS: num(10_000),
  WORKER_ENABLED: bool(true),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

export function env(): Env {
  if (!cached) cached = EnvSchema.parse(process.env);
  return cached;
}

export const SYSTEM_ACCOUNT_MAX = 1000; // 0.0.1–0.0.1000 are network/system accounts

export function mirrorBase(): string {
  const e = env();
  if (e.MIRROR_NODE_URL) return e.MIRROR_NODE_URL.replace(/\/$/, "");
  return e.HEDERA_NETWORK === "mainnet"
    ? "https://mainnet-public.mirrornode.hedera.com"
    : "https://testnet.mirrornode.hedera.com";
}

export function hashscan(kind: "transaction" | "account" | "topic" | "file" | "schedule", id: string): string {
  return `https://hashscan.io/${env().HEDERA_NETWORK}/${kind}/${encodeURIComponent(id)}`;
}

export function agentConfigured(): boolean {
  const e = env();
  return Boolean(e.NEXORA_ACCOUNT_ID && e.NEXORA_PRIVATE_KEY);
}

export function topicsConfigured(): boolean {
  const e = env();
  return Boolean(e.NEXORA_TOPIC_JOBS && e.NEXORA_TOPIC_LEDGER && e.NEXORA_TOPIC_DECISIONS);
}

export function llmConfigured(): boolean {
  return Boolean(env().ANTHROPIC_API_KEY);
}
