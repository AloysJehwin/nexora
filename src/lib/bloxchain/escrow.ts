/**
 * Nexora EVM payouts from the Bloxchain governed escrow Account on Base Sepolia.
 *
 * Server-side only (Node runtime: uses node:fs and the agent's private key). Do not import this
 * from client components. The agent key holds Broadcaster + PAYOUT_AGENT on the Account; the
 * Account itself enforces the whitelist (USDC only) and the role grants on chain.
 */
import { isAddress, zeroAddress, type Address } from "viem";
import {
  CHAIN_ID,
  ENV,
  ERC20_TRANSFER_OPERATION,
  ERC20_TRANSFER_SELECTOR,
  EXPLORER,
  GOVERNED_TX_GAS,
  NETWORK_NAME,
  USDC,
  addressFromKey,
  decodeFailure,
  erc20Args,
  erc20Balance,
  explorerTx,
  formatUsdc,
  getPublicClient,
  guardFor,
  hasErc20Transfer,
  innerSummary,
  maxPayoutUsdc,
  optionalAddress,
  optionalKey,
  parseUsdc,
  requireKey,
  signAgentErc20Call,
  signerFromKey,
} from "./core";
import { readResultsFile, recordEvent, type BloxchainResults } from "./results";

export type BloxchainConfig = {
  network: string;
  chainId: number;
  explorer: string;
  accountAddress: Address;
  agentAddress: Address;
  usdc: Address;
  /** Off-chain per-payout cap (BLOX_MAX_PAYOUT_USDC). A mitigation, not an on-chain invariant. */
  maxPayoutUsdc: number;
};

/** Public Bloxchain settings, or null when BLOX_ACCOUNT_ADDRESS / BLOX_AGENT_PRIVATE_KEY are not set. */
export function getBloxchainConfig(): BloxchainConfig | null {
  try {
    const account = optionalAddress(ENV.account);
    const agentKey = optionalKey(ENV.agentKey);
    if (!account || !agentKey) return null;
    return {
      network: NETWORK_NAME,
      chainId: CHAIN_ID,
      explorer: EXPLORER,
      accountAddress: account,
      agentAddress: addressFromKey(agentKey),
      usdc: USDC,
      maxPayoutUsdc: maxPayoutUsdc(),
    };
  } catch {
    return null;
  }
}

export type EvmPayoutResult = {
  txHash: string;
  explorerUrl: string;
  status: "success" | "reverted";
  /** Record id inside the governed Account. */
  bloxTxId?: string;
  /** The Account's record status: COMPLETED when the USDC transfer ran. */
  innerStatus?: string;
  reason?: string;
};

async function payOnce(to: `0x${string}`, amountUsdc: number): Promise<EvmPayoutResult> {
  const cfg = getBloxchainConfig();
  if (!cfg) throw new Error(`Bloxchain not configured: set ${ENV.account} and ${ENV.agentKey}`);
  if (!isAddress(to, { strict: false }) || to.toLowerCase() === zeroAddress) throw new Error(`Invalid tester address: ${to}`);
  if (to.toLowerCase() === cfg.accountAddress.toLowerCase()) throw new Error("Refusing to pay the escrow account itself");
  if (!Number.isFinite(amountUsdc) || amountUsdc <= 0) throw new Error(`Invalid USDC amount: ${amountUsdc}`);
  if (amountUsdc > cfg.maxPayoutUsdc) {
    throw new Error(`Payout ${amountUsdc} USDC exceeds the off-chain cap of ${cfg.maxPayoutUsdc} USDC (${ENV.maxPayoutUsdc})`);
  }

  const units = parseUsdc(amountUsdc);
  const agent = signerFromKey(requireKey(ENV.agentKey));
  const account = cfg.accountAddress;

  // 1) The agent signs as PAYOUT_AGENT. 2) The agent submits as Broadcaster.
  const signed = await signAgentErc20Call({
    account,
    agent,
    token: USDC,
    selector: ERC20_TRANSFER_SELECTOR,
    params: erc20Args("transfer", to, units),
    operationType: ERC20_TRANSFER_OPERATION,
  });
  const guard = guardFor(account, agent);
  let hash: `0x${string}`;
  try {
    const sent = await guard.requestAndApproveExecution(signed, { from: agent.address, gas: GOVERNED_TX_GAS });
    hash = sent.hash;
  } catch (err) {
    const d = decodeFailure(err);
    throw new Error(`Governed payout refused before sending (simulation): ${d.errorName}: ${d.message}`);
  }

  // A mined tx is not a completed payout: the Account catches a failing token call and records
  // FAILED. So read the inner record and the USDC Transfer event, not just the receipt status.
  const receipt = await getPublicClient().waitForTransactionReceipt({ hash });
  const inner = innerSummary(guard, receipt);
  const moved = hasErc20Transfer(receipt, USDC, account, to, units);
  const ok = receipt.status === "success" && inner.innerStatus === "COMPLETED" && moved;
  const reason = ok
    ? undefined
    : receipt.status !== "success"
      ? "outer transaction reverted"
      : inner.innerFailure
        ? `inner call failed: ${inner.innerFailure}`
        : `record ${inner.innerStatus ?? "unknown"}, USDC Transfer event ${moved ? "found" : "missing"}`;

  await recordEvent({
    kind: ok ? "payout-allowed" : "payout-failed",
    label: ok
      ? `ALLOWED: agent paid ${formatUsdc(units)} USDC to tester ${to}`
      : `Payout attempt to ${to} did not complete (${reason})`,
    actor: "agent",
    status: receipt.status,
    outcome: inner.innerStatus ?? (receipt.status === "success" ? "UNKNOWN" : "REVERTED"),
    txHash: hash,
    bloxTxId: inner.bloxTxId,
    blockNumber: receipt.blockNumber.toString(),
    gasUsed: receipt.gasUsed.toString(),
    details: { to, amountUsdc: formatUsdc(units), token: USDC, account, reason },
  });

  return {
    txHash: hash,
    explorerUrl: explorerTx(hash),
    status: ok ? "success" : "reverted",
    bloxTxId: inner.bloxTxId,
    innerStatus: inner.innerStatus,
    reason,
  };
}

// Payouts are serialized: the agent's EOA nonce and its meta-tx signer nonce are both sequential.
let payoutQueue: Promise<unknown> = Promise.resolve();

/** Pay a tester `amountUsdc` USDC from the governed escrow Account through the guarded path. */
export function payTesterEvm(to: `0x${string}`, amountUsdc: number): Promise<EvmPayoutResult> {
  const run = payoutQueue.then(() => payOnce(to, amountUsdc));
  payoutQueue = run.catch(() => undefined);
  return run;
}

/** USDC held by the escrow Account, or null when not configured. */
export async function getEscrowUsdcBalance(): Promise<number | null> {
  const cfg = getBloxchainConfig();
  if (!cfg) return null;
  return Number(formatUsdc(await erc20Balance(USDC, cfg.accountAddress)));
}

/** Contents of data/bloxchain.json (tx hashes and BaseScan links), or null if no script has run yet. */
export function readBloxchainResults(): Promise<BloxchainResults | null> {
  return readResultsFile();
}

export type { BloxchainResults, BloxEvent, BloxEventKind } from "./results";
