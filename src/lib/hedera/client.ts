import { AccountId, Client, PrivateKey, TransactionId } from "@hiero-ledger/sdk";
import { env } from "../config";

/** Parse a private key from the Hedera portal: DER ("302e…"/"3030…") or raw hex ECDSA ("0x…"). */
export function parsePrivateKey(text: string): PrivateKey {
  const t = text.trim();
  if (/^30[0-9a-f]{2}/i.test(t) && t.length > 70) return PrivateKey.fromStringDer(t);
  return PrivateKey.fromStringECDSA(t.replace(/^0x/, ""));
}

type Agent = { client: Client; accountId: AccountId; key: PrivateKey };

const g = globalThis as unknown as { __nexoraHedera?: Agent };

/** The agent's own Hedera client. Every transaction it signs is paid from NEXORA_ACCOUNT_ID. */
export function agent(): Agent {
  if (g.__nexoraHedera) return g.__nexoraHedera;
  const e = env();
  if (!e.NEXORA_ACCOUNT_ID || !e.NEXORA_PRIVATE_KEY) {
    throw new Error("Agent account not configured: set NEXORA_ACCOUNT_ID and NEXORA_PRIVATE_KEY");
  }
  const client = e.HEDERA_NETWORK === "mainnet" ? Client.forMainnet() : Client.forTestnet();
  const accountId = AccountId.fromString(e.NEXORA_ACCOUNT_ID);
  const key = parsePrivateKey(e.NEXORA_PRIVATE_KEY);
  client.setOperator(accountId, key);
  g.__nexoraHedera = { client, accountId, key };
  return g.__nexoraHedera;
}

/** "0.0.123@1700000000.000000042" → "0.0.123-1700000000-000000042" (Mirror Node / HashScan form). */
export function txIdToMirror(id: TransactionId | string): string {
  const s = typeof id === "string" ? id : id.toString();
  const m = s.match(/^(\d+\.\d+\.\d+)@(\d+)\.(\d+)/);
  if (!m) return s;
  return `${m[1]}-${m[2]}-${m[3].padStart(9, "0")}`;
}

/** Accept either form and return the Mirror Node form. */
export function normalizeTxId(s: string): string {
  const t = s.trim();
  if (t.includes("@")) return txIdToMirror(t);
  return t;
}

export function isAccountId(s: string): boolean {
  return /^0\.0\.\d+$/.test(s.trim());
}
