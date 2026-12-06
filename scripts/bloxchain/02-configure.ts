/**
 * 02: apply the Nexora escrow policy to the governed Account.
 *
 *   Guard batch (whitelist):  transfer(address,uint256) -> USDC only
 *                             approve(address,uint256)  registered + USDC whitelisted, but NO role holds it
 *   Role batch (RBAC):        create PAYOUT_AGENT (max 1 wallet), add the agent wallet,
 *                             grant the actions listed in src/lib/bloxchain/policy.ts
 *
 * Both batches are signed by the owner (SIGN_META_REQUEST_AND_APPROVE) and submitted by the agent
 * as Broadcaster. Configuration batches use the one-signature meta-transaction path, so they apply
 * in the same transaction: the Account's time lock does not delay them (it only applies to the
 * delayed path used by 05-refund-review.ts). No second "--approve" pass is needed here.
 *
 * Idempotent: it reads the current state first and only sends what is missing.
 *
 * Usage:
 *   tsx scripts/bloxchain/02-configure.ts --check   # read-only: policy state, plan and readiness
 *   tsx scripts/bloxchain/02-configure.ts           # send the missing batches, then check readiness
 */
import {
  RUNTIME_RBAC_FUNCTION_SELECTORS,
  TxAction,
  guardConfigBatchExecutionParams,
  roleConfigBatchExecutionParams,
} from "@bloxchain/sdk";
import { ALL_ERROR_ABI } from "@bloxchain/sdk/abi";
import {
  CONTROLLER_CONFIG_BATCH_OPERATION,
  ENV,
  ERC20_APPROVE_SELECTOR,
  ERC20_TRANSFER_SELECTOR,
  GUARD_BATCH_INNER_GAS,
  GUARD_BATCH_TX_GAS,
  MIN_GAS_ETH,
  ROLE_BATCH_INNER_GAS,
  ROLE_BATCH_TX_GAS,
  ROLE_CONFIG_BATCH_OPERATION,
  SELECTORS,
  USDC,
  accountAddress,
  agentSigner,
  checkGas,
  erc20Balance,
  formatUsdc,
  getPublicClient,
  guardFor,
  innerSummary,
  log,
  officialAddresses,
  optionalKey,
  ownerSigner,
  parseArgs,
  rbacFor,
  recordEvent,
  run,
  sameAddress,
  signNewMetaTx,
  signerFromKey,
  updateResults,
  type Signer,
} from "./common";
import {
  PAYOUT_AGENT_ROLE,
  PAYOUT_AGENT_ROLE_NAME,
  checkReadiness,
  describeGrants,
  planGuardActions,
  planRoleActions,
  readPolicyState,
} from "../../src/lib/bloxchain/policy";

run(async () => {
  const args = parseArgs();
  const checkOnly = args.flags.has("check");
  const client = getPublicClient();
  const account = accountAddress();
  const book = officialAddresses();

  // Reads are role-gated: use the owner if its key is present, else the agent (a Broadcaster).
  const agent = agentSigner();
  const ownerKey = optionalKey(ENV.ownerKey);
  const owner: Signer | null = ownerKey ? signerFromKey(ownerKey) : null;
  const reader = guardFor(account, owner ?? agent);

  log.step(`Governed Account ${account}`);
  let state = await readPolicyState(reader);
  log.info(`owner        ${state.owner}`);
  log.info(`broadcasters ${state.broadcasters.join(", ")}`);
  log.info(`recovery     ${state.recovery}`);
  log.info(`time lock    ${state.timeLockSec}s`);
  log.info(`agent        ${agent.address}`);
  log.info(`USDC held    ${formatUsdc(await erc20Balance(USDC, account))}`);
  if (!state.broadcasters.some((b) => sameAddress(b, agent.address))) {
    throw new Error(`Agent ${agent.address} is not a Broadcaster of this account (mint it with 01-mint.ts using the same agent key)`);
  }
  if (owner && !sameAddress(state.owner, owner.address)) {
    throw new Error(`${ENV.ownerKey} is ${owner.address}, but the account owner is ${state.owner}`);
  }
  log.info("current grants:");
  for (const line of describeGrants(state)) log.info(`  ${line}`);

  const guardPlan = planGuardActions(state);
  const rolePlanPreview = planRoleActions(state, agent.address);
  log.step("Plan");
  if (guardPlan.steps.length === 0 && rolePlanPreview.steps.length === 0) log.ok("Nothing to change: policy already applied.");
  for (const s of guardPlan.steps) log.info(`guard: ${s}`);
  for (const s of rolePlanPreview.steps) log.info(`role:  ${s}`);
  for (const c of rolePlanPreview.conflicts) log.warn(`conflict: ${c}`);

  if (!checkOnly && (guardPlan.actions.length > 0 || rolePlanPreview.actions.length > 0)) {
    if (!owner) throw new Error(`Missing env ${ENV.ownerKey}: the owner must sign the configuration batches`);
    await checkGas(agent.address, "agent (submits batches)", MIN_GAS_ETH);

    // ---- Guard batch: whitelist + register approve --------------------------------------------
    if (guardPlan.actions.length > 0) {
      log.step("Guard batch (owner signs, agent submits)");
      const signed = await signNewMetaTx({
        account,
        signer: owner,
        handlerSelector: SELECTORS.GUARD_CONFIG_BATCH_META_SELECTOR,
        action: TxAction.SIGN_META_REQUEST_AND_APPROVE,
        target: account,
        executionSelector: SELECTORS.GUARD_CONFIG_BATCH_EXECUTE_SELECTOR,
        executionParams: guardConfigBatchExecutionParams(client, book.GuardControllerDefinitions, guardPlan.actions),
        operationType: CONTROLLER_CONFIG_BATCH_OPERATION,
        gasLimit: GUARD_BATCH_INNER_GAS,
      });
      const guard = guardFor(account, agent);
      const res = await guard.guardConfigBatchRequestAndApprove(signed, { from: agent.address, gas: GUARD_BATCH_TX_GAS });
      log.tx("guard batch", res.hash);
      // Throws InnerTransactionFailedError if the batch mined but its record is FAILED.
      const receipt = await guard.waitForTransactionAndAssertInner(res, { abi: ALL_ERROR_ABI });
      const inner = innerSummary(guard, receipt);
      log.ok(`guard batch record ${inner.bloxTxId ?? "?"}: ${inner.innerStatus ?? "?"} (gas used ${receipt.gasUsed})`);
      await recordEvent({
        kind: "configure-guard",
        label: "Policy: USDC whitelisted for transfer; approve registered and whitelisted with no role grant",
        actor: "owner",
        status: receipt.status,
        outcome: inner.innerStatus ?? "UNKNOWN",
        txHash: res.hash,
        bloxTxId: inner.bloxTxId,
        blockNumber: receipt.blockNumber.toString(),
        gasUsed: receipt.gasUsed.toString(),
        details: { steps: guardPlan.steps, signer: owner.address, submitter: agent.address },
      });
      state = await readPolicyState(reader);
    }

    // ---- Role batch: PAYOUT_AGENT + grants ----------------------------------------------------
    const rolePlan = planRoleActions(state, agent.address);
    if (rolePlan.actions.length > 0) {
      log.step("Role batch (owner signs, agent submits)");
      const signed = await signNewMetaTx({
        account,
        signer: owner,
        handlerSelector: RUNTIME_RBAC_FUNCTION_SELECTORS.ROLE_CONFIG_BATCH_META_SELECTOR,
        action: TxAction.SIGN_META_REQUEST_AND_APPROVE,
        target: account,
        executionSelector: RUNTIME_RBAC_FUNCTION_SELECTORS.ROLE_CONFIG_BATCH_EXECUTE_SELECTOR,
        executionParams: roleConfigBatchExecutionParams(client, book.RuntimeRBACDefinitions, rolePlan.actions),
        operationType: ROLE_CONFIG_BATCH_OPERATION,
        gasLimit: ROLE_BATCH_INNER_GAS,
      });
      const rbac = rbacFor(account, agent);
      const res = await rbac.roleConfigBatchRequestAndApprove(signed, { from: agent.address, gas: ROLE_BATCH_TX_GAS });
      log.tx("role batch", res.hash);
      const receipt = await rbac.waitForTransactionAndAssertInner(res, { abi: ALL_ERROR_ABI });
      const inner = innerSummary(guardFor(account, agent), receipt);
      log.ok(`role batch record ${inner.bloxTxId ?? "?"}: ${inner.innerStatus ?? "?"} (gas used ${receipt.gasUsed})`);
      await recordEvent({
        kind: "configure-roles",
        label: `Policy: ${PAYOUT_AGENT_ROLE_NAME} created, agent added, narrow grants applied`,
        actor: "owner",
        status: receipt.status,
        outcome: inner.innerStatus ?? "UNKNOWN",
        txHash: res.hash,
        bloxTxId: inner.bloxTxId,
        blockNumber: receipt.blockNumber.toString(),
        gasUsed: receipt.gasUsed.toString(),
        details: { steps: rolePlan.steps, signer: owner.address, submitter: agent.address },
      });
      state = await readPolicyState(reader);
    }
    if (rolePlan.conflicts.length > 0) {
      throw new Error(`Existing grants conflict with the policy:\n  ${rolePlan.conflicts.join("\n  ")}`);
    }
  }

  // ---- Readiness (fail closed) -------------------------------------------------------------------
  log.step("Flow readiness: transfer(USDC) for OWNER / BROADCASTER / PAYOUT_AGENT");
  const readiness = await checkReadiness(reader, account, agent.address);
  console.log(readiness.report);
  log.info("grants now:");
  for (const line of describeGrants(state)) log.info(`  ${line}`);

  if (!checkOnly) {
    await updateResults((r) => {
      r.policy = {
        agent: agent.address,
        payoutAgentRole: PAYOUT_AGENT_ROLE,
        whitelist: {
          [`${ERC20_TRANSFER_SELECTOR} transfer(address,uint256)`]: state.transferTargets,
          [`${ERC20_APPROVE_SELECTOR} approve(address,uint256)`]: state.approveTargets,
        },
        readiness: { open: readiness.open, checkedAt: new Date().toISOString(), missing: readiness.missing },
      };
    });
  }

  if (!readiness.open) {
    if (checkOnly) {
      log.warn("Policy is not complete yet. Run without --check to apply it.");
      return;
    }
    throw new Error(`Readiness check failed:\n  ${readiness.missing.join("\n  ")}`);
  }
  log.ok("Policy applied and verified. Next: fund the account with USDC, then run 03-allowed-payout.ts.");
});
