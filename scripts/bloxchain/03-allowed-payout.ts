/**
 * 03: the ALLOWED action. The agent pays a tester in USDC from the governed escrow Account.
 *
 *   agent signs   requestAndApproveExecution(transfer(tester, amount) on USDC)   as PAYOUT_AGENT
 *   agent submits the signed request                                            as Broadcaster
 *   the Account   checks USDC is whitelisted for transfer and both roles hold their action
 *
 * This is the same code path the Nexora server uses (payTesterEvm in src/lib/bloxchain/escrow.ts).
 * Success means: outer receipt success + inner record COMPLETED + a USDC Transfer event.
 *
 * Usage:
 *   tsx scripts/bloxchain/03-allowed-payout.ts <testerAddress> <usdcAmount>
 *   tsx scripts/bloxchain/03-allowed-payout.ts 0xTester... 0.5
 */
import { payTesterEvm, getBloxchainConfig } from "../../src/lib/bloxchain/escrow";
import { checkReadiness } from "../../src/lib/bloxchain/policy";
import {
  ENV,
  MIN_GAS_ETH,
  USDC,
  accountAddress,
  agentSigner,
  checkGas,
  erc20Balance,
  formatUsdc,
  guardFor,
  log,
  parseAddress,
  parseArgs,
  parseUsdc,
  run,
  FAUCET_HINT,
} from "./common";

run(async () => {
  const args = parseArgs();
  const [toRaw, amountRaw] = args.positional;
  if (!toRaw || !amountRaw) {
    throw new Error("Usage: tsx scripts/bloxchain/03-allowed-payout.ts <testerAddress> <usdcAmount>");
  }
  const to = parseAddress(toRaw, "testerAddress");
  const amount = Number(amountRaw);
  const units = parseUsdc(amount);

  const account = accountAddress();
  const agent = agentSigner();
  const cfg = getBloxchainConfig();
  if (!cfg) throw new Error(`Set ${ENV.account} and ${ENV.agentKey}`);

  log.step("Pre-flight");
  log.info(`account ${account}`);
  log.info(`tester  ${to}`);
  log.info(`amount  ${formatUsdc(units)} USDC (off-chain cap ${cfg.maxPayoutUsdc} USDC)`);
  await checkGas(agent.address, "agent", MIN_GAS_ETH);
  const escrow = await erc20Balance(USDC, account);
  log.info(`escrow USDC balance ${formatUsdc(escrow)}`);
  if (escrow < units) throw new Error(`The account holds ${formatUsdc(escrow)} USDC, less than ${formatUsdc(units)}. ${FAUCET_HINT}`);
  const readiness = await checkReadiness(guardFor(account, agent), account, agent.address);
  if (!readiness.open) {
    console.log(readiness.report);
    throw new Error("Policy is not ready: run 02-configure.ts first");
  }
  log.ok("policy ready (whitelist + grants verified on chain)");
  const before = await erc20Balance(USDC, to);

  log.step("Governed payout (agent signs as PAYOUT_AGENT, submits as Broadcaster)");
  const result = await payTesterEvm(to, amount);
  log.tx("payout tx", result.txHash);
  log.info(`record ${result.bloxTxId ?? "?"}: ${result.innerStatus ?? "?"}`);
  const after = await erc20Balance(USDC, to);
  log.info(`tester USDC ${formatUsdc(before)} -> ${formatUsdc(after)}`);

  if (result.status !== "success") {
    throw new Error(`Payout did not complete: ${result.reason ?? "unknown reason"} (${result.explorerUrl})`);
  }
  log.ok(`ALLOWED: ${formatUsdc(units)} USDC paid to ${to}. Recorded in data/bloxchain.json.`);
});
