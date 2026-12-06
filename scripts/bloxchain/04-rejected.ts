/**
 * 04: the REJECTED actions, mined on Base Sepolia so each refusal has a BaseScan link.
 *
 *   (a) target   the agent tries to move WETH (0x4200...0006) with transfer(address,uint256).
 *                WETH is not on the transfer whitelist -> TargetNotWhitelisted(WETH, 0xa9059cbb)
 *   (b) selector the agent tries approve(USDC spender, amount) on USDC. USDC IS whitelisted for
 *                approve, but no role holds any action on approve -> NoPermission(agent)
 *
 * Each call is first simulated (eth_call) to decode the custom error, then sent with an explicit
 * gas limit (no estimation) so the revert is mined. The account itself is untouched: the outer
 * transaction reverts, no record is created, no token moves. The agent pays a little gas.
 *
 * Usage:
 *   tsx scripts/bloxchain/04-rejected.ts               # both (a) and (b), mined
 *   tsx scripts/bloxchain/04-rejected.ts --only=target # or --only=selector
 *   tsx scripts/bloxchain/04-rejected.ts --simulate    # decode the refusals only, send nothing
 */
import { basicAccountAbi } from "@bloxchain/sdk/abi";
import { encodeFunctionData, type Hex } from "viem";
import {
  ERC20_APPROVE_OPERATION,
  ERC20_APPROVE_SELECTOR,
  ERC20_TRANSFER_OPERATION,
  ERC20_TRANSFER_SELECTOR,
  GOVERNED_TX_GAS,
  MIN_GAS_ETH,
  USDC,
  WETH,
  accountAddress,
  agentSigner,
  checkGas,
  decodeFailure,
  erc20Args,
  getPublicClient,
  log,
  parseArgs,
  recordEvent,
  run,
  sendMinedRejection,
  signAgentErc20Call,
  type Address,
  type BloxEventKind,
  type Signer,
} from "./common";

type Case = {
  key: "target" | "selector";
  kind: BloxEventKind;
  title: string;
  expected: string;
  token: Address;
  selector: Hex;
  params: Hex;
  operationType: Hex;
  why: string;
};

function cases(agent: Address): Case[] {
  const oneUnit = BigInt(1_000_000); // 1 token unit at 6 decimals; WETH has 18, the amount is irrelevant
  return [
    {
      key: "target",
      kind: "rejected-target",
      title: "REJECTED: agent tried to transfer WETH (target not whitelisted)",
      expected: "TargetNotWhitelisted",
      token: WETH,
      selector: ERC20_TRANSFER_SELECTOR,
      params: erc20Args("transfer", agent, oneUnit),
      operationType: ERC20_TRANSFER_OPERATION,
      why: "Only USDC is whitelisted for transfer(address,uint256); the guard checks the token contract before anything runs.",
    },
    {
      key: "selector",
      kind: "rejected-selector",
      title: "REJECTED: agent tried approve() on USDC (whitelisted, but not permitted)",
      expected: "NoPermission",
      token: USDC,
      selector: ERC20_APPROVE_SELECTOR,
      params: erc20Args("approve", agent, oneUnit),
      operationType: ERC20_APPROVE_OPERATION,
      why: "approve(address,uint256) is registered and USDC is whitelisted for it, but no role holds any action on it.",
    },
  ];
}

/** Calldata for requestAndApproveExecution(signedMetaTx), exactly what the SDK would send. */
async function buildCall(account: Address, agent: Signer, c: Case): Promise<Hex> {
  const signed = await signAgentErc20Call({
    account,
    agent,
    token: c.token,
    selector: c.selector,
    params: c.params,
    operationType: c.operationType,
  });
  return encodeFunctionData({
    abi: basicAccountAbi,
    functionName: "requestAndApproveExecution",
    // The signed MetaTransaction object matches the ABI tuple field by field.
    args: [signed as never],
  });
}

run(async () => {
  const args = parseArgs();
  const simulate = args.flags.has("simulate");
  const only = args.values.get("only");
  const account = accountAddress();
  const agent = agentSigner();
  const selected = cases(agent.address).filter((c) => !only || c.key === only);
  if (selected.length === 0) throw new Error(`--only must be "target" or "selector"`);

  log.step(`Rejections against ${account} (agent ${agent.address})`);
  if (!simulate) await checkGas(agent.address, "agent", MIN_GAS_ETH);

  let unexpected = 0;
  for (const c of selected) {
    log.step(c.title);
    log.info(`target ${c.token}  selector ${c.selector}`);
    const data = await buildCall(account, agent, c);

    if (simulate) {
      try {
        await getPublicClient().call({ account: agent.address, to: account, data, gas: GOVERNED_TX_GAS });
        log.warn("Simulation did NOT revert: the policy would allow this. Check 02-configure.ts.");
        unexpected++;
      } catch (err) {
        const d = decodeFailure(err);
        const ok = d.errorName === c.expected;
        (ok ? log.ok : log.warn)(`simulated revert: ${d.errorName} ${JSON.stringify(d.args)}${ok ? "" : ` (expected ${c.expected})`}`);
        if (!ok) unexpected++;
      }
      continue;
    }

    const r = await sendMinedRejection({ signer: agent, to: account, data, gas: GOVERNED_TX_GAS });
    log.tx("mined rejection", r.txHash);
    const ok = r.receiptStatus === "reverted" && r.decoded.errorName === c.expected;
    log.info(`receipt status: ${r.receiptStatus}, decoded revert: ${r.decoded.errorName} ${JSON.stringify(r.decoded.args)}`);
    if (ok) log.ok(`refused on chain as expected (${c.expected})`);
    else {
      log.warn(`unexpected result (expected a reverted receipt with ${c.expected})`);
      unexpected++;
    }
    await recordEvent({
      kind: c.kind,
      label: c.title,
      actor: "agent",
      status: r.receiptStatus,
      outcome: r.decoded.errorName,
      txHash: r.txHash,
      blockNumber: r.blockNumber.toString(),
      gasUsed: r.gasUsed.toString(),
      details: {
        account,
        target: c.token,
        selector: c.selector,
        expected: c.expected,
        revertArgs: r.decoded.args,
        revertMessage: r.decoded.message,
        why: c.why,
        decodedFrom: "eth_call of the identical calldata just before sending",
      },
    });
  }

  if (unexpected > 0) throw new Error(`${unexpected} case(s) did not behave as expected`);
  log.ok(simulate ? "Both refusals decode as expected (nothing sent)." : "Rejections mined and recorded in data/bloxchain.json.");
});
