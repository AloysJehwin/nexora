/**
 * 05: a refund held for human review, using the Account's time lock (the "delayed release" path).
 *
 *   request   agent (PAYOUT_AGENT, EXECUTE_TIME_DELAY_REQUEST) calls executeWithTimeLock:
 *             a USDC transfer record is created as PENDING; nothing moves yet.
 *   cancel    owner (EXECUTE_TIME_DELAY_CANCEL) cancels it            -> CANCELLED
 *   approve   owner (EXECUTE_TIME_DELAY_APPROVE) approves it, but ONLY after releaseTime
 *             (time lock, minimum 1 day on BasicAccount)               -> COMPLETED + USDC moves
 *             --force-early sends the approval anyway before releaseTime so the refusal
 *             (BeforeReleaseTime) is mined with a BaseScan link.
 *   approve-signed
 *             owner signs SIGN_META_APPROVE, agent submits as Broadcaster. The contract lets a
 *             signed approval skip the release time by design (the owner's signature is the
 *             review). Use it to complete a refund in the demo without waiting a day.
 *
 * The model here differs from a "pending -> approved after N minutes" queue: the shortest time lock
 * the official BasicAccount accepts is 1 day, so the direct approve needs a real day of waiting.
 *
 * Usage:
 *   tsx scripts/bloxchain/05-refund-review.ts <customerAddress> <usdcAmount>   # request -> PENDING
 *   tsx scripts/bloxchain/05-refund-review.ts --status [--tx=<id>]
 *   tsx scripts/bloxchain/05-refund-review.ts --cancel [--tx=<id>]
 *   tsx scripts/bloxchain/05-refund-review.ts --approve [--tx=<id>] [--force-early]
 *   tsx scripts/bloxchain/05-refund-review.ts --approve-signed [--tx=<id>]
 * Without --tx the refund stored in data/bloxchain.json is used.
 */
import { TxAction, txIdFromReceipt } from "@bloxchain/sdk";
import { basicAccountAbi } from "@bloxchain/sdk/abi";
import { encodeFunctionData, type TransactionReceipt } from "viem";
import {
  ERC20_TRANSFER_OPERATION,
  ERC20_TRANSFER_SELECTOR,
  GOVERNED_TX_GAS,
  INNER_CALL_GAS,
  MIN_GAS_ETH,
  SELECTORS,
  USDC,
  accountAddress,
  agentSigner,
  checkGas,
  erc20Args,
  erc20Balance,
  explorerTx,
  formatUsdc,
  getPublicClient,
  guardFor,
  hasErc20Transfer,
  innerSummary,
  log,
  ownerSigner,
  parseAddress,
  parseArgs,
  parseUsdc,
  readResultsFile,
  recordEvent,
  run,
  sendMinedRejection,
  signExistingMetaTx,
  txStatusName,
  updateResults,
  type Address,
  type BloxEventKind,
  type Hex,
  type RefundState,
  FAUCET_HINT,
} from "./common";

type RecordView = {
  txId: bigint;
  status: string;
  releaseTime: bigint;
  requester: Address;
  target: Address;
  selector: Hex;
  customer?: Address;
  units?: bigint;
};

function decodeTransferParams(params: Hex): { customer: Address; units: bigint } | undefined {
  // executionParams = abi.encode(address to, uint256 amount)
  if (params.length !== 2 + 64 * 2) return undefined;
  return { customer: `0x${params.slice(26, 66)}` as Address, units: BigInt(`0x${params.slice(66)}`) };
}

async function readRecord(account: Address, txId: bigint): Promise<RecordView> {
  const rec = await guardFor(account, agentSigner()).getTransaction(txId);
  const decoded = decodeTransferParams(rec.params.executionParams);
  return {
    txId,
    status: txStatusName(Number(rec.status)),
    releaseTime: BigInt(rec.releaseTime),
    requester: rec.params.requester,
    target: rec.params.target,
    selector: rec.params.executionSelector,
    customer: decoded?.customer,
    units: decoded?.units,
  };
}

async function chainNow(): Promise<bigint> {
  return (await getPublicClient().getBlock({ blockTag: "latest" })).timestamp;
}

function describe(r: RecordView, now: bigint): void {
  log.info(`record    ${r.txId}  status ${r.status}`);
  log.info(`transfer  ${r.units !== undefined ? formatUsdc(r.units) : "?"} USDC -> ${r.customer ?? "?"} (token ${r.target})`);
  log.info(`requester ${r.requester}`);
  const left = r.releaseTime - now;
  log.info(
    `release   ${new Date(Number(r.releaseTime) * 1000).toISOString()} ` +
      (left > BigInt(0) ? `(in ${(Number(left) / 3600).toFixed(2)} h of chain time)` : "(released: approvable now)"),
  );
}

async function storeTransition(txId: bigint, status: string, hash: Hex, extra?: Partial<RefundState>): Promise<void> {
  await updateResults((res) => {
    const base: RefundState =
      res.refund && res.refund.txId === txId.toString()
        ? res.refund
        : { txId: txId.toString(), customer: "", amountUsdc: "", releaseTime: "", releaseTimeIso: "", status, history: [] };
    res.refund = {
      ...base,
      ...extra,
      status,
      history: [...base.history, { status, txHash: hash, explorerUrl: explorerTx(hash), at: new Date().toISOString() }],
    };
  });
}

async function record(
  kind: BloxEventKind,
  label: string,
  actor: "owner" | "agent",
  receipt: TransactionReceipt,
  outcome: string,
  txId: bigint,
  details: Record<string, unknown>,
): Promise<void> {
  await recordEvent({
    kind,
    label,
    actor,
    status: receipt.status,
    outcome,
    txHash: receipt.transactionHash,
    bloxTxId: txId.toString(),
    blockNumber: receipt.blockNumber.toString(),
    gasUsed: receipt.gasUsed.toString(),
    details,
  });
}

async function resolveTxId(tx: string | undefined): Promise<bigint> {
  if (tx) return BigInt(tx);
  const stored = (await readResultsFile())?.refund?.txId;
  if (!stored) throw new Error("No refund in data/bloxchain.json: pass --tx=<id> or create one first");
  return BigInt(stored);
}

run(async () => {
  const args = parseArgs(process.argv.slice(2), ["tx"]);
  const account = accountAddress();
  const mode = args.flags.has("cancel")
    ? "cancel"
    : args.flags.has("approve-signed")
      ? "approve-signed"
      : args.flags.has("approve")
        ? "approve"
        : args.flags.has("status")
          ? "status"
          : "request";

  // ---- request ---------------------------------------------------------------------------------
  if (mode === "request") {
    const [customerRaw, amountRaw] = args.positional;
    if (!customerRaw || !amountRaw) {
      throw new Error("Usage: tsx scripts/bloxchain/05-refund-review.ts <customerAddress> <usdcAmount>  (or --status/--cancel/--approve)");
    }
    const customer = parseAddress(customerRaw, "customerAddress");
    const units = parseUsdc(amountRaw);
    const agent = agentSigner();
    log.step(`Refund request: ${formatUsdc(units)} USDC -> ${customer}, held by the time lock`);
    await checkGas(agent.address, "agent", MIN_GAS_ETH);
    const escrow = await erc20Balance(USDC, account);
    if (escrow < units) log.warn(`Account holds ${formatUsdc(escrow)} USDC: approval would fail until it is funded. ${FAUCET_HINT}`);

    const guard = guardFor(account, agent);
    const res = await guard.executeWithTimeLock(
      USDC,
      BigInt(0),
      ERC20_TRANSFER_SELECTOR,
      erc20Args("transfer", customer, units),
      INNER_CALL_GAS,
      ERC20_TRANSFER_OPERATION,
      { from: agent.address, gas: GOVERNED_TX_GAS },
    );
    log.tx("request tx", res.hash);
    const receipt = await getPublicClient().waitForTransactionReceipt({ hash: res.hash });
    if (receipt.status !== "success") throw new Error(`Request reverted: ${explorerTx(res.hash)}`);
    const txId = txIdFromReceipt(receipt, { address: account });
    if (txId === undefined) throw new Error("No TransactionEvent from the account in the receipt");
    const rec = await readRecord(account, txId);
    describe(rec, await chainNow());
    await storeTransition(txId, rec.status, res.hash, {
      customer,
      amountUsdc: formatUsdc(units),
      releaseTime: rec.releaseTime.toString(),
      releaseTimeIso: new Date(Number(rec.releaseTime) * 1000).toISOString(),
    });
    await record("refund-requested", `Refund ${formatUsdc(units)} USDC to ${customer} held for review (${rec.status})`, "agent", receipt, rec.status, txId, {
      customer,
      amountUsdc: formatUsdc(units),
      releaseTime: rec.releaseTime.toString(),
    });
    log.ok(`Refund record ${txId} is ${rec.status}. Next: --cancel, --approve (after release) or --approve-signed.`);
    return;
  }

  const txId = await resolveTxId(args.values.get("tx"));
  const now = await chainNow();
  const rec = await readRecord(account, txId);
  log.step(`Refund record ${txId}`);
  describe(rec, now);
  if (mode === "status") return;
  if (rec.status !== "PENDING") throw new Error(`Record ${txId} is ${rec.status}; only a PENDING record can be reviewed`);

  // ---- cancel ----------------------------------------------------------------------------------
  if (mode === "cancel") {
    const owner = ownerSigner();
    log.step("Owner cancels the refund");
    await checkGas(owner.address, "owner", MIN_GAS_ETH);
    const guard = guardFor(account, owner);
    const res = await guard.cancelTimeLockExecution(txId, { from: owner.address, gas: GOVERNED_TX_GAS });
    log.tx("cancel tx", res.hash);
    const receipt = await getPublicClient().waitForTransactionReceipt({ hash: res.hash });
    const after = await readRecord(account, txId);
    log.info(`receipt ${receipt.status}; record now ${after.status}`);
    await storeTransition(txId, after.status, res.hash);
    await record("refund-cancelled", `Refund record ${txId} cancelled by the owner (${after.status})`, "owner", receipt, after.status, txId, {
      customer: rec.customer,
      units: rec.units?.toString(),
    });
    if (after.status !== "CANCELLED") throw new Error(`Expected CANCELLED, got ${after.status}`);
    log.ok("PENDING -> CANCELLED. No USDC moved.");
    return;
  }

  const customer = rec.customer;
  const units = rec.units;
  if (!customer || units === undefined) throw new Error("Could not decode the record's transfer parameters");

  // ---- approve (direct, after release time) ----------------------------------------------------
  if (mode === "approve") {
    const owner = ownerSigner();
    await checkGas(owner.address, "owner", MIN_GAS_ETH);
    if (now < rec.releaseTime) {
      if (!args.flags.has("force-early")) {
        throw new Error(
          `Time lock still running until ${new Date(Number(rec.releaseTime) * 1000).toISOString()}. ` +
            "Wait, use --approve-signed (owner co-signs), or add --force-early to mine the BeforeReleaseTime refusal.",
        );
      }
      log.step("Owner approves BEFORE release time (expected refusal, mined)");
      const data = encodeFunctionData({ abi: basicAccountAbi, functionName: "approveTimeLockExecution", args: [txId] });
      const r = await sendMinedRejection({ signer: owner, to: account, data, gas: GOVERNED_TX_GAS });
      log.tx("early approve (rejected)", r.txHash);
      log.info(`receipt ${r.receiptStatus}; decoded revert ${r.decoded.errorName} ${JSON.stringify(r.decoded.args)}`);
      const receipt = await getPublicClient().getTransactionReceipt({ hash: r.txHash });
      await record("refund-approve-early-rejected", `REJECTED: approval of refund ${txId} before its release time`, "owner", receipt, r.decoded.errorName, txId, {
        releaseTime: rec.releaseTime.toString(),
        revertArgs: r.decoded.args,
      });
      await storeTransition(txId, "PENDING", r.txHash);
      if (r.decoded.errorName !== "BeforeReleaseTime") throw new Error(`Expected BeforeReleaseTime, got ${r.decoded.errorName}`);
      log.ok("Refused on chain: the time lock holds. The record stays PENDING.");
      return;
    }
    log.step("Owner approves after release time");
    const guard = guardFor(account, owner);
    const res = await guard.approveTimeLockExecution(txId, { from: owner.address, gas: GOVERNED_TX_GAS });
    log.tx("approve tx", res.hash);
    const receipt = await getPublicClient().waitForTransactionReceipt({ hash: res.hash });
    await finishApproval("owner approveTimeLockExecution", "owner", receipt, res.hash);
    return;
  }

  // ---- approve-signed (owner signature, agent submits; release time skipped by design) ---------
  const owner = ownerSigner();
  const agent = agentSigner();
  log.step("Owner signs the approval, agent submits it as Broadcaster");
  await checkGas(agent.address, "agent", MIN_GAS_ETH);
  const signed = await signExistingMetaTx({
    account,
    signer: owner,
    txId,
    handlerSelector: SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR,
    action: TxAction.SIGN_META_APPROVE,
  });
  const guard = guardFor(account, agent);
  const res = await guard.approveTimeLockExecutionWithMetaTx(signed, { from: agent.address, gas: GOVERNED_TX_GAS });
  log.tx("signed approve tx", res.hash);
  const receipt = await getPublicClient().waitForTransactionReceipt({ hash: res.hash });
  await finishApproval("owner-signed approveTimeLockExecutionWithMetaTx", "agent", receipt, res.hash);

  async function finishApproval(path: string, actor: "owner" | "agent", receipt: TransactionReceipt, hash: Hex): Promise<void> {
    const inner = innerSummary(guardFor(account, agentSigner()), receipt);
    const moved = hasErc20Transfer(receipt, USDC, account, customer!, units!);
    const after = await readRecord(account, txId);
    log.info(`receipt ${receipt.status}; record ${after.status}; USDC Transfer event ${moved ? "found" : "missing"}`);
    if (inner.innerFailure) log.warn(`inner call failed: ${inner.innerFailure}`);
    await storeTransition(txId, after.status, hash);
    const ok = receipt.status === "success" && after.status === "COMPLETED" && moved;
    await record(
      "refund-approved",
      ok ? `Refund ${formatUsdc(units!)} USDC to ${customer} approved (${path})` : `Refund approval for ${txId} did not complete (${after.status})`,
      actor,
      receipt,
      after.status,
      txId,
      { path, customer, amountUsdc: formatUsdc(units!), innerFailure: inner.innerFailure },
    );
    if (!ok) throw new Error(`Approval did not complete: record ${after.status}${inner.innerFailure ? `, ${inner.innerFailure}` : ""}`);
    log.ok(`PENDING -> COMPLETED: ${formatUsdc(units!)} USDC refunded to ${customer}.`);
  }
});
