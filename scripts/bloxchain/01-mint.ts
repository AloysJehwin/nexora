/**
 * 01: mint the Nexora escrow as a Bloxchain governed Account (BasicFactory -> BasicAccount clone)
 * on Base Sepolia, using the official address catalog shipped in @bloxchain/contracts.
 *
 *   owner       = BLOX_OWNER_PRIVATE_KEY's address (human supervisor; must send the mint itself)
 *   broadcaster = BLOX_AGENT_PRIVATE_KEY's address (Nexora agent)
 *   recovery    = BLOX_RECOVERY_ADDRESS (cold)
 *   time lock   = BLOX_TIMELOCK_SEC (default 86400 = the BasicAccount minimum of 1 day)
 *
 * Usage:
 *   tsx scripts/bloxchain/01-mint.ts --dry-run   # read-only: verify RPC, catalog and contracts; no keys needed
 *   tsx scripts/bloxchain/01-mint.ts             # mint (about 16.3M gas, sent directly from the owner EOA)
 *   tsx scripts/bloxchain/01-mint.ts --force     # mint again even if BLOX_ACCOUNT_ADDRESS is set
 */
import { BasicFactory, assertOwnedAccount, basicFactorySendGasLimit } from "@bloxchain/sdk";
import { basicFactoryAbi } from "@bloxchain/sdk/abi";
import { formatEther, formatGwei } from "viem";
import {
  CHAIN,
  CHAIN_ID,
  ENV,
  addressFromKey,
  bloxchainAppUrl,
  envSummary,
  explorerAddress,
  explorerTx,
  getPublicClient,
  guardFor,
  log,
  officialAddresses,
  officialNetwork,
  optionalAddress,
  optionalKey,
  ownerSigner,
  agentSigner,
  parseArgs,
  recordEvent,
  recoveryAddress,
  rpcHost,
  run,
  sameAddress,
  timelockSec,
  updateResults,
  FAUCET_HINT,
} from "./common";

run(async () => {
  const args = parseArgs();
  const dryRun = args.flags.has("dry-run");
  const client = getPublicClient();

  log.step("Network and official deployment");
  const chainId = await client.getChainId();
  log.info(`RPC host: ${rpcHost()}  chainId: ${chainId}`);
  if (chainId !== CHAIN_ID) throw new Error(`RPC is on chain ${chainId}, expected Base Sepolia ${CHAIN_ID}`);
  const network = officialNetwork();
  const book = officialAddresses();
  log.info(`Catalog ${book.catalog} (updated ${book.catalogUpdated}), network "${network.network}" status ${network.status}`);
  for (const name of [
    "BasicFactory",
    "BasicAccount",
    "EngineBlox",
    "SecureOwnableDefinitions",
    "RuntimeRBACDefinitions",
    "GuardControllerDefinitions",
  ] as const) {
    const addr = book[name];
    const code = await client.getCode({ address: addr });
    const size = code ? (code.length - 2) / 2 : 0;
    if (size === 0) throw new Error(`${name} ${addr} has no code on Base Sepolia`);
    log.ok(`${name.padEnd(27)} ${addr}  (${size} bytes of code)`);
  }
  const impl = await client.readContract({ address: book.BasicFactory, abi: basicFactoryAbi, functionName: "implementation" });
  if (!sameAddress(String(impl), book.BasicAccount)) {
    throw new Error(`BasicFactory.implementation() = ${String(impl)}, catalog says ${book.BasicAccount}`);
  }
  log.ok(`BasicFactory.implementation() matches the catalog BasicAccount`);
  const sendGas = basicFactorySendGasLimit(network);
  const gasPrice = await client.getGasPrice();
  const mintCost = sendGas * gasPrice;
  log.info(`Mint send gas limit ${sendGas} at ${formatGwei(gasPrice)} gwei => max ~${formatEther(mintCost)} ETH`);

  if (dryRun) {
    log.step("Env (dry run, no transaction)");
    for (const [k, v] of Object.entries(envSummary())) log.info(`${k}: ${v}`);
    const ownerKey = optionalKey(ENV.ownerKey);
    const agentKey = optionalKey(ENV.agentKey);
    if (ownerKey) log.info(`owner  ${addressFromKey(ownerKey)}: ${formatEther(await client.getBalance({ address: addressFromKey(ownerKey) }))} ETH`);
    if (agentKey) log.info(`agent  ${addressFromKey(agentKey)}: ${formatEther(await client.getBalance({ address: addressFromKey(agentKey) }))} ETH`);
    const existing = optionalAddress(ENV.account);
    if (existing) {
      const factory = new BasicFactory(client, undefined, book.BasicFactory, CHAIN, sendGas);
      log.info(`${ENV.account} ${existing}: minted by official factory = ${await factory.isClone(existing)}`);
    }
    log.ok("Dry run complete: RPC, catalog and on-chain contracts look right.");
    return;
  }

  const existing = optionalAddress(ENV.account);
  if (existing && !args.flags.has("force")) {
    throw new Error(`${ENV.account} is already set (${existing}). Re-run with --force to mint another account.`);
  }

  log.step("Mint");
  const owner = ownerSigner();
  const agent = agentSigner().address;
  const recovery = recoveryAddress();
  if (sameAddress(owner.address, agent) || sameAddress(owner.address, recovery) || sameAddress(agent, recovery)) {
    throw new Error("Owner, agent (broadcaster) and recovery must be three different addresses");
  }
  const timeLock = timelockSec();
  log.info(`owner       ${owner.address}`);
  log.info(`broadcaster ${agent} (Nexora agent)`);
  log.info(`recovery    ${recovery}`);
  log.info(`time lock   ${timeLock}s`);
  const ownerBal = await client.getBalance({ address: owner.address });
  log.info(`owner balance ${formatEther(ownerBal)} ETH`);
  if (ownerBal < mintCost) throw new Error(`Owner needs about ${formatEther(mintCost)} ETH for the mint. ${FAUCET_HINT}`);

  // The SDK simulates with the same gas, then sends with the catalog gas limit (never a bare estimate).
  const factory = new BasicFactory(client, owner.wallet, book.BasicFactory, CHAIN, sendGas);
  const sent = await factory.cloneBlox(
    { initialOwner: owner.address, broadcaster: agent, recovery, timeLockPeriodSec: timeLock },
    { from: owner.address },
  );
  log.tx("mint tx", sent.hash);
  const receipt = await sent.wait();
  if (receipt.status !== "success") throw new Error(`Mint reverted: ${explorerTx(sent.hash)}`);
  const account = factory.cloneAddressFromReceipt(receipt);
  if (!account) throw new Error("No BloxCloned event in the mint receipt");
  await assertOwnedAccount(client, account, owner.address);
  log.ok(`Governed Account: ${account}  (gas used ${receipt.gasUsed})`);

  const reader = guardFor(account, owner);
  const [broadcasters, onChainRecovery, onChainTimeLock] = await Promise.all([
    reader.getBroadcasters(),
    reader.getRecovery(),
    reader.getTimeLockPeriodSec(),
  ]);
  log.info(`broadcasters ${broadcasters.join(", ")}`);
  log.info(`recovery     ${onChainRecovery}`);
  log.info(`time lock    ${onChainTimeLock}s`);

  await updateResults((r) => {
    r.officialAddresses = book;
    r.account = {
      address: account,
      owner: owner.address,
      broadcasters,
      recovery: onChainRecovery,
      timeLockPeriodSec: onChainTimeLock.toString(),
      mintTxHash: sent.hash,
      mintExplorerUrl: explorerTx(sent.hash),
      accountExplorerUrl: explorerAddress(account),
      bloxchainAppUrl: bloxchainAppUrl(account),
    };
  });
  await recordEvent({
    kind: "mint",
    label: `Governed Account minted from official BasicFactory ${book.BasicFactory}`,
    actor: "owner",
    status: receipt.status,
    outcome: "MINTED",
    txHash: sent.hash,
    blockNumber: receipt.blockNumber.toString(),
    gasUsed: receipt.gasUsed.toString(),
    details: { account, owner: owner.address, broadcaster: agent, recovery, timeLockSec: timeLock.toString() },
  });

  log.step("Next");
  log.info(`Add this line to .env (or .env.local):\n\n   ${ENV.account}=${account}\n`);
  log.info(`Account on BaseScan: ${explorerAddress(account)}`);
  log.info(`Bloxchain Platform (Base Sepolia support unverified): ${bloxchainAppUrl(account)}`);
  log.info("Fund the Account with Base Sepolia USDC (https://faucet.circle.com), then run 02-configure.ts.");
});
