/**
 * data/bloxchain.json: the Bloxchain evidence file the Next.js app shows and posts to Hedera HCS.
 * Every on-chain action (allowed, rejected, held, cancelled) is appended as an event with its
 * Base Sepolia tx hash and BaseScan link. Node runtime only.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import sdkPkg from "@bloxchain/sdk/package.json" with { type: "json" };
import contractsPkg from "@bloxchain/contracts/package.json" with { type: "json" };
import { mutateJsonDoc, readJsonDoc, remoteStore } from "../store";
import { CHAIN_ID, EXPLORER, NETWORK_NAME, explorerTx, type OfficialAddressBook } from "./core";

export type BloxEventKind =
  | "mint"
  | "configure-guard"
  | "configure-roles"
  | "payout-allowed"
  | "payout-failed"
  | "rejected-target"
  | "rejected-selector"
  | "refund-requested"
  | "refund-cancelled"
  | "refund-approved"
  | "refund-approve-early-rejected";

export type BloxEvent = {
  id: string;
  kind: BloxEventKind;
  label: string;
  actor: "owner" | "agent";
  /** Outer transaction receipt status. */
  status: "success" | "reverted";
  /** What the account decided: COMPLETED, PENDING, CANCELLED, FAILED, or the revert name. */
  outcome: string;
  txHash: string;
  explorerUrl: string;
  bloxTxId?: string;
  blockNumber?: string;
  gasUsed?: string;
  details?: Record<string, unknown>;
  at: string;
};

export type RefundState = {
  txId: string;
  customer: string;
  amountUsdc: string;
  releaseTime: string;
  releaseTimeIso: string;
  status: string;
  history: { status: string; txHash: string; explorerUrl: string; at: string }[];
};

export type BloxchainResults = {
  network: { name: string; chainId: number; explorer: string };
  packages: { sdk: string; contracts: string };
  officialAddresses?: OfficialAddressBook;
  account?: {
    address: string;
    owner: string;
    broadcasters: string[];
    recovery: string;
    timeLockPeriodSec: string;
    mintTxHash: string;
    mintExplorerUrl: string;
    accountExplorerUrl: string;
    bloxchainAppUrl: string;
  };
  policy?: {
    agent: string;
    payoutAgentRole: string;
    whitelist: Record<string, string[]>;
    readiness: { open: boolean; checkedAt: string; missing: string[] };
  };
  refund?: RefundState;
  events: BloxEvent[];
  latest: Partial<Record<BloxEventKind, BloxEvent>>;
  updatedAt: string;
};

export function resultsPath(): string {
  const dir = process.env.NEXORA_DATA_DIR ?? path.join(process.cwd(), "data");
  return path.join(dir, "bloxchain.json");
}

function emptyResults(): BloxchainResults {
  return {
    network: { name: NETWORK_NAME, chainId: CHAIN_ID, explorer: EXPLORER },
    packages: { sdk: sdkPkg.version, contracts: contractsPkg.version },
    events: [],
    latest: {},
    updatedAt: new Date().toISOString(),
  };
}

/** On the remote store (Vercel) the results live next to the db; the bundled file is the starting point. */
const REMOTE_DOC = "bloxchain.json";

export async function readResultsFile(): Promise<BloxchainResults | null> {
  if (remoteStore()) {
    const doc = await readJsonDoc<BloxchainResults>(REMOTE_DOC);
    if (doc) return doc;
  }
  return readLocalResults();
}

async function readLocalResults(): Promise<BloxchainResults | null> {
  try {
    const raw = await fs.readFile(resultsPath(), "utf8");
    return JSON.parse(raw) as BloxchainResults;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
}

const jsonReplacer = (_k: string, v: unknown) => (typeof v === "bigint" ? v.toString() : v);

let writeChain: Promise<unknown> = Promise.resolve();

/** Read, mutate and atomically rewrite data/bloxchain.json (creates data/ if missing). */
export function updateResults(mutate: (r: BloxchainResults) => void): Promise<BloxchainResults> {
  if (remoteStore()) {
    return mutateJsonDoc(
      REMOTE_DOC,
      async () => (await readLocalResults()) ?? emptyResults(),
      (current: BloxchainResults) => {
        current.events ??= [];
        current.latest ??= {};
        current.network = { name: NETWORK_NAME, chainId: CHAIN_ID, explorer: EXPLORER };
        current.packages = { sdk: sdkPkg.version, contracts: contractsPkg.version };
        mutate(current);
        current.updatedAt = new Date().toISOString();
        return current;
      },
      jsonReplacer,
    );
  }
  const run = writeChain.then(async () => {
    const current = (await readLocalResults()) ?? emptyResults();
    current.events ??= [];
    current.latest ??= {};
    current.network = { name: NETWORK_NAME, chainId: CHAIN_ID, explorer: EXPLORER };
    current.packages = { sdk: sdkPkg.version, contracts: contractsPkg.version };
    mutate(current);
    current.updatedAt = new Date().toISOString();
    const file = resultsPath();
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(current, jsonReplacer, 2) + "\n", "utf8");
    await fs.rename(tmp, file);
    return current;
  });
  writeChain = run.catch(() => undefined);
  return run;
}

export type NewEvent = Omit<BloxEvent, "id" | "at" | "explorerUrl"> & { explorerUrl?: string };

/** Append one on-chain event and mark it as the latest of its kind. */
export async function recordEvent(e: NewEvent): Promise<BloxEvent> {
  const event: BloxEvent = {
    ...e,
    explorerUrl: e.explorerUrl ?? explorerTx(e.txHash),
    id: `${e.kind}-${e.txHash.slice(2, 10)}`,
    at: new Date().toISOString(),
  };
  await updateResults((r) => {
    r.events.push(event);
    r.latest[event.kind] = event;
  });
  return event;
}
