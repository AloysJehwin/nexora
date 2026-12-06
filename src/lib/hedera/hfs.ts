import { FileAppendTransaction, FileContentsQuery, FileCreateTransaction, Hbar, Status } from "@hiero-ledger/sdk";
import { agent, txIdToMirror } from "./client";

const FIRST_CHUNK = 4000;
// FileCreate and FileAppend pay for bytes x lifetime (about 1.8 HBAR per KB on testnet). The cap is a
// guard: a file that would cost more than this fails rather than eating a run's margin.
const MAX_FEE = new Hbar(5);

/** Store a document on Hedera File Service, paid from the agent's account. */
export async function storeFile(contents: string, memo: string): Promise<{ fileId: string; txIds: string[] }> {
  const { client, key } = agent();
  const bytes = Buffer.from(contents, "utf8");
  const head = bytes.subarray(0, FIRST_CHUNK);
  const rest = bytes.subarray(FIRST_CHUNK);

  const create = await new FileCreateTransaction()
    .setKeys([key.publicKey])
    .setContents(head)
    .setFileMemo(memo.slice(0, 100))
    .setMaxTransactionFee(MAX_FEE)
    .execute(client);
  const receipt = await create.getReceipt(client);
  if (receipt.status !== Status.Success || !receipt.fileId) throw new Error(`file create failed: ${receipt.status}`);
  const fileId = receipt.fileId;
  const txIds = [txIdToMirror(create.transactionId)];

  if (rest.length > 0) {
    const appends = await new FileAppendTransaction()
      .setFileId(fileId)
      .setContents(rest)
      .setMaxChunks(40)
      .setMaxTransactionFee(MAX_FEE)
      .executeAll(client);
    for (const a of appends) {
      await a.getReceipt(client);
      txIds.push(txIdToMirror(a.transactionId));
    }
  }
  return { fileId: fileId.toString(), txIds };
}

export async function readFile(fileId: string): Promise<string> {
  const { client } = agent();
  const bytes = await new FileContentsQuery().setFileId(fileId).execute(client);
  return Buffer.from(bytes).toString("utf8");
}
