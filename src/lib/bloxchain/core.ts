/**
 * Bloxchain (ParticleCS) governed escrow account on Base Sepolia: shared core.
 *
 * Used by the Next.js server (Node runtime only) and by the scripts in scripts/bloxchain/.
 * Environment variables are read lazily, inside functions, so a script can load dotenv first.
 * Private keys are only parsed here and are never logged or returned.
 *
 * Imports stay relative and ESM so `tsx` can run the scripts without path aliases.
 */
import official from "@bloxchain/contracts/official-deployed-addresses.json" with { type: "json" };
import {
  ALL_ERROR_ABI,
  EngineBlox,
  GUARD_CONTROLLER_FUNCTION_SELECTORS,
  GuardController,
  MetaTransactionSigner,
  RuntimeRBAC,
  TxAction,
  assertNetworkIsOfficial,
  explainError,
  getOfficialAddress,
  getOfficialBasicMint,
  metaTxDeadlineFor,
  resolveOfficialNetwork,
  txStatusName,
  type MetaTransaction,
  type OfficialAddressesFile,
  type ResolvedOfficialNetwork,
} from "@bloxchain/sdk";
import {
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  getAddress,
  http,
  isAddress,
  keccak256,
  parseEventLogs,
  parseUnits,
  toFunctionSelector,
  toHex,
  type Address,
  type Chain,
  type Hex,
  type PublicClient,
  type TransactionReceipt,
  type WalletClient,
} from "viem";
import { privateKeyToAccount, type PrivateKeyAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

// ---------------------------------------------------------------------------------------------
// Network and token constants
// ---------------------------------------------------------------------------------------------

export const CHAIN: Chain = baseSepolia;
export const CHAIN_ID = 84532;
export const NETWORK_NAME = "base-sepolia";
export const EXPLORER = "https://sepolia.basescan.org";
export const DEFAULT_RPC_URL = "https://sepolia.base.org";

/** Circle USDC on Base Sepolia (6 decimals). The only payout token the policy whitelists. */
export const USDC: Address = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
export const USDC_DECIMALS = 6;
/** WETH predeploy on Base Sepolia. Deliberately NOT whitelisted: used to show TargetNotWhitelisted. */
export const WETH: Address = "0x4200000000000000000000000000000000000006";

export const ERC20_TRANSFER_SELECTOR = EngineBlox.ERC20_TRANSFER_SELECTOR as Hex; // transfer(address,uint256)
export const ERC20_APPROVE_SIGNATURE = "approve(address,uint256)";
export const ERC20_APPROVE_SELECTOR = toFunctionSelector(ERC20_APPROVE_SIGNATURE); // 0x095ea7b3
export const ERC20_TRANSFER_OPERATION = keccak256(toHex("ERC20_TRANSFER"));
export const ERC20_APPROVE_OPERATION_NAME = "ERC20_APPROVE";
export const ERC20_APPROVE_OPERATION = keccak256(toHex(ERC20_APPROVE_OPERATION_NAME));
export const CONTROLLER_CONFIG_BATCH_OPERATION = keccak256(toHex("CONTROLLER_CONFIG_BATCH"));
export const ROLE_CONFIG_BATCH_OPERATION = keccak256(toHex("ROLE_CONFIG_BATCH"));

export const SELECTORS = GUARD_CONTROLLER_FUNCTION_SELECTORS;

/** Gas the account forwards to the token call itself (signed into the request). */
export const INNER_CALL_GAS = BigInt(300_000);
/**
 * Outer gas for governed executions. Always explicit: an estimate can be too low because the
 * account catches the inner call's failure (the outer tx then "succeeds" with a FAILED record).
 */
export const GOVERNED_TX_GAS = BigInt(1_000_000);
/** Inner/outer gas for owner-signed configuration batches (well under the 2^24 per-tx cap). */
export const GUARD_BATCH_INNER_GAS = BigInt(1_500_000);
export const GUARD_BATCH_TX_GAS = BigInt(2_200_000);
export const ROLE_BATCH_INNER_GAS = BigInt(3_000_000);
export const ROLE_BATCH_TX_GAS = BigInt(3_800_000);

/** BasicAccount accepts a time lock between 1 and 90 days. */
export const MIN_TIMELOCK_SEC = BigInt(86_400);
export const MAX_TIMELOCK_SEC = BigInt(90) * BigInt(86_400);

// ---------------------------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------------------------

export const ENV = {
  rpcUrl: "BASE_SEPOLIA_RPC_URL",
  ownerKey: "BLOX_OWNER_PRIVATE_KEY",
  agentKey: "BLOX_AGENT_PRIVATE_KEY",
  recovery: "BLOX_RECOVERY_ADDRESS",
  account: "BLOX_ACCOUNT_ADDRESS",
  maxPayoutUsdc: "BLOX_MAX_PAYOUT_USDC",
  timelockSec: "BLOX_TIMELOCK_SEC",
} as const;

function envValue(name: string): string | undefined {
  const v = process.env[name]?.trim();
  return v ? v : undefined;
}

export function rpcUrl(): string {
  return envValue(ENV.rpcUrl) ?? DEFAULT_RPC_URL;
}

/** Host of the RPC URL only, safe to print (full URLs can embed API keys). */
export function rpcHost(): string {
  try {
    return new URL(rpcUrl()).host;
  } catch {
    return "(invalid RPC URL)";
  }
}

function parsePrivateKey(raw: string, name: string): Hex {
  const t = raw.trim();
  const hex = t.startsWith("0x") ? t : `0x${t}`;
  // Never include the value in the message.
  if (!/^0x[0-9a-fA-F]{64}$/.test(hex)) throw new Error(`${name} must be a 32-byte hex private key`);
  return hex as Hex;
}

export function parseAddress(raw: string, name: string): Address {
  const t = raw.trim();
  if (!isAddress(t, { strict: false })) throw new Error(`${name} is not a valid EVM address: ${t}`);
  return getAddress(t);
}

export function optionalKey(name: string): Hex | null {
  const v = envValue(name);
  return v ? parsePrivateKey(v, name) : null;
}

export function requireKey(name: string): Hex {
  const k = optionalKey(name);
  if (!k) throw new Error(`Missing env ${name}`);
  return k;
}

export function optionalAddress(name: string): Address | null {
  const v = envValue(name);
  return v ? parseAddress(v, name) : null;
}

export function requireAddress(name: string): Address {
  const a = optionalAddress(name);
  if (!a) throw new Error(`Missing env ${name}`);
  return a;
}

export function maxPayoutUsdc(): number {
  const v = envValue(ENV.maxPayoutUsdc);
  const n = v === undefined ? 10 : Number(v);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${ENV.maxPayoutUsdc} must be a positive number`);
  return n;
}

export function timelockSec(): bigint {
  const v = envValue(ENV.timelockSec);
  const n = v === undefined ? MIN_TIMELOCK_SEC : BigInt(v);
  if (n < MIN_TIMELOCK_SEC || n > MAX_TIMELOCK_SEC) {
    throw new Error(`${ENV.timelockSec} must be between ${MIN_TIMELOCK_SEC} and ${MAX_TIMELOCK_SEC} seconds`);
  }
  return n;
}

// ---------------------------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------------------------

export type Signer = { address: Address; account: PrivateKeyAccount; wallet: WalletClient };

const clientCache = new Map<string, PublicClient>();

export function getPublicClient(): PublicClient {
  const url = rpcUrl();
  let c = clientCache.get(url);
  if (!c) {
    // Cast: Base Sepolia's OP-stack formatters make the chain-specific client type stricter
    // than the SDK's plain PublicClient parameter.
    c = createPublicClient({ chain: CHAIN, transport: http(url) }) as unknown as PublicClient;
    clientCache.set(url, c);
  }
  return c;
}

export function signerFromKey(key: Hex): Signer {
  const account = privateKeyToAccount(key);
  const wallet = createWalletClient({ account, chain: CHAIN, transport: http(rpcUrl()) }) as unknown as WalletClient;
  return { address: account.address, account, wallet };
}

/** Address for a key without keeping a wallet around. */
export function addressFromKey(key: Hex): Address {
  return privateKeyToAccount(key).address;
}

// ---------------------------------------------------------------------------------------------
// Official deployment (from the installed @bloxchain/contracts package)
// ---------------------------------------------------------------------------------------------

export function officialNetwork(): ResolvedOfficialNetwork {
  const network = resolveOfficialNetwork(official as unknown as OfficialAddressesFile, CHAIN_ID);
  assertNetworkIsOfficial(network);
  return network;
}

export type OfficialAddressBook = {
  BasicFactory: Address;
  BasicAccount: Address;
  EngineBlox: Address;
  SecureOwnableDefinitions: Address;
  RuntimeRBACDefinitions: Address;
  GuardControllerDefinitions: Address;
  catalog: string;
  catalogUpdated: string;
  source: string;
};

export function officialAddresses(): OfficialAddressBook {
  const network = officialNetwork();
  const mint = getOfficialBasicMint(network);
  const file = official as unknown as { updated?: string; catalog?: { id?: string } };
  return {
    BasicFactory: mint.factory,
    BasicAccount: mint.implementation,
    EngineBlox: getOfficialAddress(network, "EngineBlox"),
    SecureOwnableDefinitions: getOfficialAddress(network, "SecureOwnableDefinitions"),
    RuntimeRBACDefinitions: getOfficialAddress(network, "RuntimeRBACDefinitions"),
    GuardControllerDefinitions: getOfficialAddress(network, "GuardControllerDefinitions"),
    catalog: file.catalog?.id ?? "unknown",
    catalogUpdated: file.updated ?? "unknown",
    source: "@bloxchain/contracts/official-deployed-addresses.json (networks.base-sepolia, status official)",
  };
}

// ---------------------------------------------------------------------------------------------
// Account wrappers
// ---------------------------------------------------------------------------------------------

/** GuardController bound to the BasicAccount clone. Reads are role-gated: pass a signer that holds a role. */
export function guardFor(account: Address, signer?: Signer): GuardController {
  return new GuardController(getPublicClient(), signer?.wallet, account, CHAIN);
}

export function rbacFor(account: Address, signer?: Signer): RuntimeRBAC {
  return new RuntimeRBAC(getPublicClient(), signer?.wallet, account, CHAIN);
}

// ---------------------------------------------------------------------------------------------
// Meta-transactions (EIP-712 digest built by the contract; signed with signTypedData)
// ---------------------------------------------------------------------------------------------

export type NewMetaTxInput = {
  account: Address;
  signer: Signer;
  handlerSelector: Hex;
  action: TxAction;
  target: Address;
  executionSelector: Hex;
  executionParams: Hex;
  operationType: Hex;
  gasLimit: bigint;
  ttlSec?: number;
};

export async function signNewMetaTx(p: NewMetaTxInput): Promise<MetaTransaction> {
  const client = getPublicClient();
  const reader = guardFor(p.account, p.signer);
  const deadline = await metaTxDeadlineFor(client, p.ttlSec ?? 3600); // a duration, not a timestamp
  const params = await reader.createMetaTxParams(p.account, p.handlerSelector, p.action, deadline, BigInt(0), p.signer.address);
  const unsigned = await reader.generateUnsignedMetaTransactionForNew(
    p.signer.address,
    p.target,
    BigInt(0),
    p.gasLimit,
    p.operationType,
    p.executionSelector,
    p.executionParams,
    params,
  );
  return new MetaTransactionSigner(client, p.signer.wallet, p.account, CHAIN).signMetaTransactionWithWallet(unsigned);
}

/** Owner signature over an existing (PENDING) record, e.g. SIGN_META_APPROVE. */
export async function signExistingMetaTx(p: {
  account: Address;
  signer: Signer;
  txId: bigint;
  handlerSelector: Hex;
  action: TxAction;
  ttlSec?: number;
}): Promise<MetaTransaction> {
  const client = getPublicClient();
  const reader = guardFor(p.account, p.signer);
  const deadline = await metaTxDeadlineFor(client, p.ttlSec ?? 3600);
  const params = await reader.createMetaTxParams(p.account, p.handlerSelector, p.action, deadline, BigInt(0), p.signer.address);
  const unsigned = await reader.generateUnsignedMetaTransactionForExisting(p.txId, params);
  return new MetaTransactionSigner(client, p.signer.wallet, p.account, CHAIN).signMetaTransactionWithWallet(unsigned);
}

/** ABI-encoded arguments for an ERC-20 call, without the 4-byte selector (what the account stores). */
export function erc20Args(fn: "transfer" | "approve", who: Address, amount: bigint): Hex {
  const data = encodeFunctionData({ abi: erc20Abi, functionName: fn, args: [who, amount] });
  return `0x${data.slice(10)}` as Hex;
}

/**
 * The agent (PAYOUT_AGENT) signs a one-signature request for an ERC-20 call on `token`.
 * The agent then submits it itself as Broadcaster. The account checks the target whitelist and
 * both roles' grants on chain.
 */
export function signAgentErc20Call(p: {
  account: Address;
  agent: Signer;
  token: Address;
  selector: Hex;
  params: Hex;
  operationType: Hex;
}): Promise<MetaTransaction> {
  return signNewMetaTx({
    account: p.account,
    signer: p.agent,
    handlerSelector: SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR,
    action: TxAction.SIGN_META_REQUEST_AND_APPROVE,
    target: p.token,
    executionSelector: p.selector,
    executionParams: p.params,
    operationType: p.operationType,
    gasLimit: INNER_CALL_GAS,
  });
}

// ---------------------------------------------------------------------------------------------
// Errors, receipts, explorer links
// ---------------------------------------------------------------------------------------------

export type DecodedFailure = { errorName: string; message: string; args: Record<string, string> };

function stringifyArgs(args: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(args ?? {})) out[k] = typeof v === "bigint" ? v.toString() : String(v);
  return out;
}

/** Decode a viem/SDK error into the Bloxchain custom error name (TargetNotWhitelisted, NoPermission, ...). */
export function decodeFailure(err: unknown): DecodedFailure {
  const ex = explainError(err, { abi: ALL_ERROR_ABI });
  return { errorName: ex.errorName, message: ex.message, args: stringifyArgs(ex.args) };
}

export function explorerTx(hash: string): string {
  return `${EXPLORER}/tx/${hash}`;
}

export function explorerAddress(address: string): string {
  return `${EXPLORER}/address/${address}`;
}

/** The Bloxchain Platform workspace link (Base Sepolia support in the Platform UI is unverified). */
export function bloxchainAppUrl(account: string): string {
  return `https://bloxchain.app/workspace/${CHAIN_ID}/${account}`;
}

export function parseUsdc(amount: number | string): bigint {
  const n = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`USDC amount must be a positive number (got ${amount})`);
  return parseUnits(n.toFixed(USDC_DECIMALS), USDC_DECIMALS);
}

export function formatUsdc(units: bigint): string {
  return formatUnits(units, USDC_DECIMALS);
}

export async function erc20Balance(token: Address, holder: Address): Promise<bigint> {
  return getPublicClient().readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [holder] });
}

/** True when the receipt carries an ERC-20 Transfer(from -> to, value) emitted by `token`. */
export function hasErc20Transfer(receipt: TransactionReceipt, token: Address, from: Address, to: Address, value: bigint): boolean {
  const logs = parseEventLogs({ abi: erc20Abi, logs: receipt.logs, eventName: "Transfer" });
  return logs.some(
    (l) =>
      l.address.toLowerCase() === token.toLowerCase() &&
      l.args.from.toLowerCase() === from.toLowerCase() &&
      l.args.to.toLowerCase() === to.toLowerCase() &&
      l.args.value === value,
  );
}

export type InnerSummary = { bloxTxId?: string; innerStatus?: string; innerFailure?: string };

/** The account's own record outcome(s) in a mined receipt (COMPLETED / FAILED / CANCELLED). */
export function innerSummary(guard: GuardController, receipt: TransactionReceipt): InnerSummary {
  const outcomes = guard.readInnerOutcomes(receipt, { abi: ALL_ERROR_ABI });
  const o = outcomes[outcomes.length - 1];
  if (!o) return {};
  return {
    bloxTxId: o.txId.toString(),
    innerStatus: o.statusName,
    innerFailure: o.failure ? o.failure.errorName : undefined,
  };
}

export { txStatusName };

export type MinedRejection = {
  txHash: Hex;
  explorerUrl: string;
  receiptStatus: "success" | "reverted";
  blockNumber: bigint;
  gasUsed: bigint;
  /** Revert decoded from an eth_call of the exact same calldata, made just before sending. */
  decoded: DecodedFailure;
};

/**
 * Send a call that the account is expected to refuse, so the refusal is MINED with an explorer
 * link (not just a local simulation error). It first simulates the identical call to decode the
 * custom error, refuses to send if the simulation would succeed, then sends with explicit gas so
 * no gas estimation (which would also revert) is attempted.
 */
export async function sendMinedRejection(p: { signer: Signer; to: Address; data: Hex; gas: bigint }): Promise<MinedRejection> {
  const client = getPublicClient();
  let decoded: DecodedFailure | null = null;
  try {
    await client.call({ account: p.signer.address, to: p.to, data: p.data, gas: p.gas });
  } catch (err) {
    decoded = decodeFailure(err);
  }
  if (!decoded) {
    throw new Error("Simulation did not revert: refusing to send a call that the account would accept.");
  }
  const hash = await p.signer.wallet.sendTransaction({
    account: p.signer.account,
    chain: CHAIN,
    to: p.to,
    data: p.data,
    gas: p.gas,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  return {
    txHash: hash,
    explorerUrl: explorerTx(hash),
    receiptStatus: receipt.status,
    blockNumber: receipt.blockNumber,
    gasUsed: receipt.gasUsed,
    decoded,
  };
}
