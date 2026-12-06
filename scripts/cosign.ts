/**
 * Human co-signature for an escalated payout scheduled from the 2-of-2 treasury.
 * The human key lives only on the operator's machine; it is never given to the agent.
 *
 *   HUMAN_PRIVATE_KEY=... pnpm tsx scripts/cosign.ts 0.0.<scheduleId>
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { ScheduleSignTransaction } from "@hiero-ledger/sdk";
import { agent, parsePrivateKey } from "../src/lib/hedera/client";

async function main() {
  const scheduleId = process.argv[2];
  if (!scheduleId) throw new Error("usage: tsx scripts/cosign.ts <scheduleId>");
  if (!process.env.HUMAN_PRIVATE_KEY) throw new Error("HUMAN_PRIVATE_KEY is not set");
  const human = parsePrivateKey(process.env.HUMAN_PRIVATE_KEY);
  const { client } = agent();
  const tx = await new ScheduleSignTransaction().setScheduleId(scheduleId).freezeWith(client).sign(human);
  const resp = await tx.execute(client);
  const receipt = await resp.getReceipt(client);
  console.log(`Co-signed ${scheduleId}: ${receipt.status.toString()}`);
  client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
