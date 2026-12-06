/**
 * 00: balances and funding moves for the Bloxchain wallets on Base Sepolia.
 *
 *   tsx scripts/bloxchain/00-gas.ts                          # ETH and USDC of owner, agent and the Account
 *   tsx scripts/bloxchain/00-gas.ts --eth-to-owner=0.0005    # agent sends ETH to the owner (fund one, split)
 *   tsx scripts/bloxchain/00-gas.ts --eth-to-agent=0.001     # owner sends ETH to the agent
 *   tsx scripts/bloxchain/00-gas.ts --usdc-to-account=5      # owner sends USDC into the governed Account
 *
 * Only one wallet needs funding from a faucet; this moves gas to the other. Private keys are never printed.
 */
import { erc20Abi, formatEther, parseEther, type Address } from "viem";
import {
  USDC,
  agentSigner,
  erc20Balance,
  formatUsdc,
  getPublicClient,
  log,
  optionalAddress,
  ownerSigner,
  parseArgs,
  parseUsdc,
  ENV,
  type Signer,
} from "./common";

async function show(label: string, who: Address) {
  const client = getPublicClient();
  const [eth, usdc] = await Promise.all([client.getBalance({ address: who }), erc20Balance(USDC, who)]);
  log.info(`${label.padEnd(8)} ${who}  ${formatEther(eth)} ETH  ${formatUsdc(usdc)} USDC`);
}

async function sendEth(from: Signer, to: Address, eth: string) {
  const hash = await from.wallet.sendTransaction({ account: from.account, chain: from.wallet.chain, to, value: parseEther(eth) });
  await getPublicClient().waitForTransactionReceipt({ hash });
  log.tx(`sent ${eth} ETH to ${to}`, hash);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const owner = ownerSigner();
  const agent = agentSigner();
  const account = optionalAddress(ENV.account);

  const toOwner = args.values.get("eth-to-owner");
  const toAgent = args.values.get("eth-to-agent");
  const usdcToAccount = args.values.get("usdc-to-account");

  if (toOwner) await sendEth(agent, owner.address, toOwner);
  if (toAgent) await sendEth(owner, agent.address, toAgent);
  if (usdcToAccount) {
    if (!account) throw new Error(`${ENV.account} is not set yet (run 01-mint.ts first).`);
    const hash = await owner.wallet.writeContract({
      account: owner.account,
      chain: owner.wallet.chain,
      address: USDC,
      abi: erc20Abi,
      functionName: "transfer",
      args: [account, parseUsdc(usdcToAccount)],
    });
    await getPublicClient().waitForTransactionReceipt({ hash });
    log.tx(`sent ${usdcToAccount} USDC into the Account`, hash);
  }

  log.step("Balances on Base Sepolia");
  await show("owner", owner.address);
  await show("agent", agent.address);
  if (account) await show("account", account);
}

main().catch((err) => {
  console.error((err as Error).message);
  process.exit(1);
});
