import { env, SYSTEM_ACCOUNT_MAX } from "../config";
import { isAccountId } from "../hedera/client";
import { fundingParent, getAccount, tsToIso } from "../hedera/mirror";
import type { Application, Role, Run, ScreeningResult } from "../types";

/**
 * Deterministic applicant screening against the Mirror Node. Every outcome has a reason code
 * that is published to HCS, so a rejected applicant can see exactly which rule applied.
 */

function isNeutralFunder(account: string): boolean {
  const num = Number(account.split(".")[2]);
  return env().NEUTRAL_FUNDERS.includes(account) || (Number.isFinite(num) && num <= SYSTEM_ACCOUNT_MAX);
}

function reject(reasonCode: string, detail: string, checks: ScreeningResult["checks"], extra: Partial<ScreeningResult> = {}): ScreeningResult {
  return { status: "rejected", reasonCode, detail, checks, ...extra };
}

export async function screenApplicant(input: {
  run: Run;
  account: string;
  role: Role;
  existing: Application[]; // applications already filed for this run
  agentAccount: string;
}): Promise<ScreeningResult> {
  const { run, account, role, existing, agentAccount } = input;
  const e = env();
  const checks: ScreeningResult["checks"] = {};
  const deep = run.adaptive.screeningDepth === "deep";

  if (!isAccountId(account)) return reject("invalid_account", "Use a Hedera account ID like 0.0.12345.", checks);
  if (run.status !== "open") return reject("run_not_open", "This run is not accepting applicants.", checks);

  const accepted = existing.filter((a) => a.screening.status === "accepted");
  const sameRole = accepted.filter((a) => a.role === role);
  const slots = run.payment?.slots ?? 0;
  const roleCap = role === "reviewer" ? (run.payment?.review ? 2 : 0) : slots * 2; // overbook: some reports fail
  checks.role_capacity = `${sameRole.length}/${roleCap}`;
  if (sameRole.length >= roleCap) return reject("run_full", `No ${role} places left on this run.`, checks);

  if (account === agentAccount) return reject("self_dealing", "The agent cannot hire itself.", checks);
  if (account === run.payment?.payer) return reject("builder_cannot_test", "The builder who paid for the run cannot be paid to test it.", checks);
  if (e.TEAM_ACCOUNTS.includes(account)) return reject("team_wallet", "Nexora team wallets cannot be paid as testers.", checks);

  const info = await getAccount(account);
  checks.exists = Boolean(info && !info.deleted);
  if (!info || info.deleted) return reject("account_not_found", "Account not found on the Mirror Node.", checks);

  const createdAt = info.created_timestamp ? tsToIso(info.created_timestamp) : undefined;
  checks.created_at = createdAt ?? null;
  if (createdAt && run.openedAt && e.REJECT_ACCOUNTS_CREATED_AFTER_RUN && createdAt > run.openedAt) {
    return reject("account_created_after_run", "Wallets created after the run opened are not accepted.", checks, { accountCreatedAt: createdAt });
  }
  if (deep && createdAt && Date.now() - new Date(createdAt).getTime() < 24 * 3600_000) {
    return reject("account_too_new", "Deep screening is on for this run: accounts must be at least 24 hours old.", checks, { accountCreatedAt: createdAt });
  }

  const parent = await fundingParent(account);
  checks.funding_parent = parent;
  const neutral = parent ? isNeutralFunder(parent) : true;
  checks.funding_parent_neutral = neutral;
  if (parent && e.TEAM_ACCOUNTS.includes(parent)) {
    return reject("funded_by_team", "This wallet was funded by a Nexora team wallet.", checks, { fundingParent: parent, accountCreatedAt: createdAt });
  }
  if (parent && parent === run.payment?.payer) {
    return reject("funded_by_builder", "This wallet was funded by the builder who paid for the run.", checks, { fundingParent: parent, accountCreatedAt: createdAt });
  }
  if (parent && parent === agentAccount) {
    return reject("funded_by_agent", "This wallet was funded by Nexora itself.", checks, { fundingParent: parent, accountCreatedAt: createdAt });
  }
  if (parent && !neutral) {
    const limit = deep ? 1 : e.CLUSTER_LIMIT;
    const siblings = accepted.filter((a) => a.screening.fundingParent === parent);
    checks.siblings_with_same_parent = siblings.length;
    if (siblings.length >= limit) {
      return reject(
        "shared_funding_parent",
        `Funded by ${parent}, which already funded ${siblings.length} accepted applicant(s) on this run.`,
        checks,
        { fundingParent: parent, accountCreatedAt: createdAt },
      );
    }
  }

  return {
    status: "accepted",
    reasonCode: "passed",
    detail: deep ? "Passed deep screening." : "Passed screening.",
    checks,
    fundingParent: parent ?? undefined,
    accountCreatedAt: createdAt,
  };
}
