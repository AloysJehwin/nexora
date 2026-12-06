/**
 * The Nexora escrow policy for the governed Account: which targets are whitelisted and which role
 * holds which action on which selector. 02-configure.ts applies it; the readiness check reads it.
 *
 * Remember what the guard checks: only (target contract, function selector) plus the caller's and
 * signer's role grants. It never decodes calldata, so it does not bound amounts or recipients.
 */
import {
  EngineBlox,
  GuardConfigActionType,
  RoleConfigActionType,
  TxAction,
  createBitmapFromActions,
  encodeAddFunctionToRole,
  encodeAddTargetToWhitelist,
  encodeAddWallet,
  encodeCreateRole,
  encodeRegisterFunction,
  flowReadiness,
  formatFlowReadiness,
  fromContractValue,
  getActionsFromBitmap,
  getBitValue,
  isBitSet,
  txActionName,
  type GuardConfigAction,
  type GuardController,
  type RoleConfigAction,
} from "@bloxchain/sdk";
import { keccak256, toBytes, type Address, type Hex } from "viem";
import {
  ERC20_APPROVE_OPERATION_NAME,
  ERC20_APPROVE_SELECTOR,
  ERC20_APPROVE_SIGNATURE,
  ERC20_TRANSFER_SELECTOR,
  SELECTORS,
  USDC,
  getPublicClient,
  officialAddresses,
} from "./core";

export const PAYOUT_AGENT_ROLE_NAME = "PAYOUT_AGENT";
export const PAYOUT_AGENT_ROLE = keccak256(toBytes(PAYOUT_AGENT_ROLE_NAME));
export const OWNER_ROLE = EngineBlox.OWNER_ROLE as Hex;
export const BROADCASTER_ROLE = EngineBlox.BROADCASTER_ROLE as Hex;

export const ROLE_NAMES: Record<string, string> = {
  [PAYOUT_AGENT_ROLE.toLowerCase()]: PAYOUT_AGENT_ROLE_NAME,
  [OWNER_ROLE.toLowerCase()]: "OWNER_ROLE",
  [BROADCASTER_ROLE.toLowerCase()]: "BROADCASTER_ROLE",
};

export const SELECTOR_NAMES: Record<string, string> = {
  [ERC20_TRANSFER_SELECTOR.toLowerCase()]: "transfer(address,uint256)",
  [ERC20_APPROVE_SELECTOR.toLowerCase()]: ERC20_APPROVE_SIGNATURE,
  [SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR.toLowerCase()]: "requestAndApproveExecution(MetaTransaction)",
  [SELECTORS.EXECUTE_WITH_TIMELOCK_SELECTOR.toLowerCase()]: "executeWithTimeLock(...)",
  [SELECTORS.APPROVE_TIMELOCK_EXECUTION_SELECTOR.toLowerCase()]: "approveTimeLockExecution(uint256)",
  [SELECTORS.CANCEL_TIMELOCK_EXECUTION_SELECTOR.toLowerCase()]: "cancelTimeLockExecution(uint256)",
  [SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR.toLowerCase()]: "approveTimeLockExecutionWithMetaTx(MetaTransaction)",
};

export type PlannedGrant = {
  role: Hex;
  roleName: string;
  selector: Hex;
  actions: TxAction[];
  handlerForSelectors: Hex[];
  why: string;
};

/**
 * Role grants beyond the BasicAccount defaults.
 *
 * A wallet needs the action on BOTH the execution selector (transfer) and the handler selector it
 * calls (e.g. requestAndApproveExecution). The defaults already give OWNER and BROADCASTER their
 * handler grants, so only PAYOUT_AGENT needs handler grants here. Those two handler grants are
 * permanent: the handler schemas are non-revocable (only removing the whole role clears them).
 */
export function plannedGrants(): PlannedGrant[] {
  return [
    {
      role: PAYOUT_AGENT_ROLE,
      roleName: PAYOUT_AGENT_ROLE_NAME,
      selector: ERC20_TRANSFER_SELECTOR,
      actions: [TxAction.SIGN_META_REQUEST_AND_APPROVE, TxAction.EXECUTE_TIME_DELAY_REQUEST],
      handlerForSelectors: [SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR, SELECTORS.EXECUTE_WITH_TIMELOCK_SELECTOR],
      why: "agent signs tester payouts (one-signature path) and files time-locked refund requests",
    },
    {
      role: PAYOUT_AGENT_ROLE,
      roleName: PAYOUT_AGENT_ROLE_NAME,
      selector: SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR,
      actions: [TxAction.SIGN_META_REQUEST_AND_APPROVE],
      handlerForSelectors: [SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR],
      why: "handler grant for the signer of requestAndApproveExecution (non-revocable schema)",
    },
    {
      role: PAYOUT_AGENT_ROLE,
      roleName: PAYOUT_AGENT_ROLE_NAME,
      selector: SELECTORS.EXECUTE_WITH_TIMELOCK_SELECTOR,
      actions: [TxAction.EXECUTE_TIME_DELAY_REQUEST],
      handlerForSelectors: [SELECTORS.EXECUTE_WITH_TIMELOCK_SELECTOR],
      why: "handler grant to file time-locked requests (non-revocable schema)",
    },
    {
      role: BROADCASTER_ROLE,
      roleName: "BROADCASTER_ROLE",
      selector: ERC20_TRANSFER_SELECTOR,
      actions: [TxAction.EXECUTE_META_REQUEST_AND_APPROVE, TxAction.EXECUTE_META_APPROVE],
      handlerForSelectors: [
        SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR,
        SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR,
      ],
      why: "broadcaster submits signed payouts and owner-signed refund approvals",
    },
    {
      role: OWNER_ROLE,
      roleName: "OWNER_ROLE",
      selector: ERC20_TRANSFER_SELECTOR,
      actions: [TxAction.EXECUTE_TIME_DELAY_APPROVE, TxAction.EXECUTE_TIME_DELAY_CANCEL, TxAction.SIGN_META_APPROVE],
      handlerForSelectors: [
        SELECTORS.APPROVE_TIMELOCK_EXECUTION_SELECTOR,
        SELECTORS.CANCEL_TIMELOCK_EXECUTION_SELECTOR,
        SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR,
      ],
      why: "human owner reviews refunds: cancel, approve after release, or co-sign approval",
    },
  ];
}

type Permission = { functionSelector: Hex; grantedActionsBitmap: number | bigint; handlerForSelectors: Hex[] };

export type PolicyState = {
  owner: Address;
  broadcasters: Address[];
  recovery: Address;
  timeLockSec: bigint;
  transferTargets: Address[];
  approveRegistered: boolean;
  approveTargets: Address[];
  roleExists: boolean;
  roleWallets: Address[];
  permissions: Record<string, Permission[]>;
};

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

/** Read everything the policy touches. `reader` must be built with a wallet that holds a role. */
export async function readPolicyState(reader: GuardController): Promise<PolicyState> {
  const [owner, broadcasters, recovery, timeLockSec, supportedRoles, supportedFunctions, transferTargets] = await Promise.all([
    reader.owner(),
    reader.getBroadcasters(),
    reader.getRecovery(),
    reader.getTimeLockPeriodSec(),
    reader.getSupportedRoles(),
    reader.getSupportedFunctions(),
    reader.getFunctionWhitelistTargets(ERC20_TRANSFER_SELECTOR),
  ]);
  const roleExists = supportedRoles.some((r) => r.toLowerCase() === PAYOUT_AGENT_ROLE.toLowerCase());
  const approveRegistered = supportedFunctions.some((s) => s.toLowerCase() === ERC20_APPROVE_SELECTOR.toLowerCase());
  const approveTargets = approveRegistered ? await safe(reader.getFunctionWhitelistTargets(ERC20_APPROVE_SELECTOR), []) : [];
  const roleWallets = roleExists ? await safe(reader.getAuthorizedWallets(PAYOUT_AGENT_ROLE), []) : [];
  const permissions: Record<string, Permission[]> = {};
  for (const role of [OWNER_ROLE, BROADCASTER_ROLE, PAYOUT_AGENT_ROLE]) {
    if (role === PAYOUT_AGENT_ROLE && !roleExists) {
      permissions[role.toLowerCase()] = [];
      continue;
    }
    permissions[role.toLowerCase()] = (await reader.getActiveRolePermissions(role)) as Permission[];
  }
  return {
    owner,
    broadcasters,
    recovery,
    timeLockSec,
    transferTargets,
    approveRegistered,
    approveTargets,
    roleExists,
    roleWallets,
    permissions,
  };
}

const has = (list: readonly string[], a: string) => list.some((x) => x.toLowerCase() === a.toLowerCase());

export type GrantCheck = { grant: PlannedGrant; present: boolean; missingActions: TxAction[] };

export function checkGrants(state: PolicyState): GrantCheck[] {
  return plannedGrants().map((grant) => {
    const perms = state.permissions[grant.role.toLowerCase()] ?? [];
    const perm = perms.find((p) => p.functionSelector.toLowerCase() === grant.selector.toLowerCase());
    if (!perm) return { grant, present: false, missingActions: [...grant.actions] };
    const bitmap = fromContractValue(perm.grantedActionsBitmap);
    return { grant, present: true, missingActions: grant.actions.filter((a) => !isBitSet(bitmap, a)) };
  });
}

/**
 * Guard batch: whitelist USDC for transfer; register approve(address,uint256) and whitelist USDC for
 * it too, with NO role grant, so the approve rejection shows "whitelisted is not permitted".
 */
export function planGuardActions(state: PolicyState): { actions: GuardConfigAction[]; steps: string[] } {
  const client = getPublicClient();
  const defs = officialAddresses().GuardControllerDefinitions;
  const actions: GuardConfigAction[] = [];
  const steps: string[] = [];
  if (!has(state.transferTargets, USDC)) {
    actions.push({
      actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST,
      data: encodeAddTargetToWhitelist(client, defs, ERC20_TRANSFER_SELECTOR, USDC),
    });
    steps.push(`ADD_TARGET_TO_WHITELIST transfer(address,uint256) -> USDC ${USDC}`);
  }
  if (!state.approveRegistered) {
    actions.push({
      actionType: GuardConfigActionType.REGISTER_FUNCTION,
      data: encodeRegisterFunction(client, defs, ERC20_APPROVE_SIGNATURE, ERC20_APPROVE_OPERATION_NAME, [
        TxAction.SIGN_META_REQUEST_AND_APPROVE,
        TxAction.EXECUTE_META_REQUEST_AND_APPROVE,
      ]),
    });
    steps.push(`REGISTER_FUNCTION ${ERC20_APPROVE_SIGNATURE} as ${ERC20_APPROVE_OPERATION_NAME} (no role will hold it)`);
  }
  if (!has(state.approveTargets, USDC)) {
    actions.push({
      actionType: GuardConfigActionType.ADD_TARGET_TO_WHITELIST,
      data: encodeAddTargetToWhitelist(client, defs, ERC20_APPROVE_SELECTOR, USDC),
    });
    steps.push(`ADD_TARGET_TO_WHITELIST ${ERC20_APPROVE_SIGNATURE} -> USDC ${USDC} (whitelisted, still not permitted)`);
  }
  return { actions, steps };
}

/** Role batch, in the order the contract requires: CREATE_ROLE -> ADD_WALLET -> ADD_FUNCTION_TO_ROLE. */
export function planRoleActions(
  state: PolicyState,
  agent: Address,
): { actions: RoleConfigAction[]; steps: string[]; conflicts: string[] } {
  const client = getPublicClient();
  const defs = officialAddresses().RuntimeRBACDefinitions;
  const actions: RoleConfigAction[] = [];
  const steps: string[] = [];
  const conflicts: string[] = [];
  if (!state.roleExists) {
    actions.push({ actionType: RoleConfigActionType.CREATE_ROLE, data: encodeCreateRole(client, defs, PAYOUT_AGENT_ROLE_NAME, BigInt(1)) });
    steps.push(`CREATE_ROLE ${PAYOUT_AGENT_ROLE_NAME} (max 1 wallet)`);
  }
  if (!has(state.roleWallets, agent)) {
    actions.push({ actionType: RoleConfigActionType.ADD_WALLET, data: encodeAddWallet(client, defs, PAYOUT_AGENT_ROLE, agent) });
    steps.push(`ADD_WALLET ${PAYOUT_AGENT_ROLE_NAME} <- agent ${agent}`);
  }
  for (const c of checkGrants(state)) {
    const label = `${c.grant.roleName} on ${SELECTOR_NAMES[c.grant.selector.toLowerCase()] ?? c.grant.selector}`;
    if (!c.present) {
      actions.push({
        actionType: RoleConfigActionType.ADD_FUNCTION_TO_ROLE,
        data: encodeAddFunctionToRole(client, defs, c.grant.role, {
          functionSelector: c.grant.selector,
          grantedActionsBitmap: getBitValue(createBitmapFromActions(c.grant.actions)),
          handlerForSelectors: c.grant.handlerForSelectors,
        }),
      });
      steps.push(`ADD_FUNCTION_TO_ROLE ${label}: ${c.grant.actions.map(txActionName).join(" | ")}`);
    } else if (c.missingActions.length > 0) {
      conflicts.push(
        `${label} exists but lacks ${c.missingActions.map(txActionName).join(", ")}. ` +
          "Change it by hand with REMOVE_FUNCTION_FROM_ROLE + ADD_FUNCTION_TO_ROLE in one batch " +
          "(handler selectors are non-revocable: only REMOVE_ROLE clears them).",
      );
    }
  }
  return { actions, steps, conflicts };
}

export type Readiness = { open: boolean; report: string; missing: string[] };

/**
 * Fail-closed check of the whole policy: SDK flowReadiness for transfer(USDC) across the three
 * roles, plus the agent's role memberships and its handler grants.
 */
export async function checkReadiness(reader: GuardController, account: Address, agent: Address): Promise<Readiness> {
  const flow = await flowReadiness(reader, {
    selector: ERC20_TRANSFER_SELECTOR,
    targets: [USDC],
    accountAddress: account,
    roles: plannedGrants()
      .filter((g) => g.selector === ERC20_TRANSFER_SELECTOR)
      .map((g) => ({ role: g.role, actions: g.actions })),
  });
  const extra: string[] = [];
  const state = await readPolicyState(reader);
  if (!has(state.broadcasters, agent)) extra.push(`agent ${agent} is not a Broadcaster of the account`);
  if (!has(state.roleWallets, agent)) extra.push(`agent ${agent} is not in ${PAYOUT_AGENT_ROLE_NAME}`);
  for (const c of checkGrants(state)) {
    if (c.grant.selector === ERC20_TRANSFER_SELECTOR) continue; // covered by flowReadiness
    if (!c.present || c.missingActions.length > 0) {
      extra.push(
        `grant: ${c.grant.roleName} lacks ${c.missingActions.map(txActionName).join(", ")} on ` +
          `${SELECTOR_NAMES[c.grant.selector.toLowerCase()] ?? c.grant.selector}`,
      );
    }
  }
  const open = flow.open && extra.length === 0;
  const report = [formatFlowReadiness(flow), ...extra.map((m) => `  extra check failed: ${m}`)].join("\n");
  return { open, report, missing: [...flow.missing, ...extra] };
}

/** Human-readable grant table for logs. */
export function describeGrants(state: PolicyState): string[] {
  const lines: string[] = [];
  for (const role of [OWNER_ROLE, BROADCASTER_ROLE, PAYOUT_AGENT_ROLE]) {
    const perms = state.permissions[role.toLowerCase()] ?? [];
    const relevant = perms.filter((p) => SELECTOR_NAMES[p.functionSelector.toLowerCase()]);
    for (const p of relevant) {
      const actions = getActionsFromBitmap(fromContractValue(p.grantedActionsBitmap)).map(txActionName).join(" | ");
      lines.push(`${ROLE_NAMES[role.toLowerCase()]} on ${SELECTOR_NAMES[p.functionSelector.toLowerCase()]}: ${actions}`);
    }
  }
  return lines;
}
