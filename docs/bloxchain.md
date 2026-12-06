# Nexora on Bloxchain: governed tester escrow on Base Sepolia

Nexora pays testers who are paid on EVM from a **Bloxchain governed Account** on Base Sepolia
(chain 84532). The Account holds the run's USDC escrow. The Nexora agent holds a narrow role. The
rules (which token, which function, who may sign, who may submit, what waits for a human) are
enforced **on chain** by the Account, not by Nexora's server.

- Packages: `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0 (both the latest on npm when this was written, pinned in `package.json`).
- Account type: `BasicAccount` clone minted from the official `BasicFactory`.
- Payout token: Circle USDC on Base Sepolia, `0x036CbD53842c5426634e7929541eC2318f3dCF7e` (6 decimals).

## Official addresses used

Read from the installed package's catalog, `@bloxchain/contracts/official-deployed-addresses.json`
(catalog `createx-v1.1.0`, updated 2026-12-02, network `base-sepolia`, status `official`), through the
SDK helpers `resolveOfficialNetwork` + `assertNetworkIsOfficial` + `getOfficialBasicMint` /
`getOfficialAddress`. Nothing is hard-coded in Nexora.

| Contract | Base Sepolia address |
| --- | --- |
| BasicFactory | `0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8` |
| BasicAccount (implementation) | `0xcD82b509a099B69e612eBC8c20bBe9f900b17402` |
| EngineBlox | `0x3500b5A7B73d691b32Cec7BB7346DC16E78808a3` |
| SecureOwnableDefinitions | `0x45Daf8A1ad56F9D6095Df38E562DDDcDBc2652e7` |
| RuntimeRBACDefinitions | `0xeBF95EA80E5A5576f49b1458bAbbe5694E01C895` |
| GuardControllerDefinitions | `0xC3978841885f8C6f7B408B7264C63842d66D0b2C` |

Confirmed on chain with `01-mint.ts --dry-run`: all six addresses have code on Base Sepolia and
`BasicFactory.implementation()` equals the catalog `BasicAccount`.

## Role map

| Who | Key / env | On-chain role | What it may do |
| --- | --- | --- | --- |
| Human owner (supervisor) | `BLOX_OWNER_PRIVATE_KEY` | `OWNER_ROLE` | Mints the Account; signs every policy change; cancels or approves held refunds; can co-sign an approval. |
| Nexora agent | `BLOX_AGENT_PRIVATE_KEY` | `BROADCASTER_ROLE` + `PAYOUT_AGENT` (custom, max 1 wallet) | Signs USDC `transfer` payouts (one signature); submits signed requests; files time-locked refund requests. Nothing else. |
| Recovery | `BLOX_RECOVERY_ADDRESS` (address only) | `RECOVERY_ROLE` | Cold key that can recover ownership. Never used by Nexora. |

Grants added by `02-configure.ts` (on top of the BasicAccount defaults):

| Role | Function | Actions | Why |
| --- | --- | --- | --- |
| PAYOUT_AGENT | `transfer(address,uint256)` | `SIGN_META_REQUEST_AND_APPROVE`, `EXECUTE_TIME_DELAY_REQUEST` | Sign payouts; file refund requests |
| PAYOUT_AGENT | `requestAndApproveExecution` (handler) | `SIGN_META_REQUEST_AND_APPROVE` | A signer needs the action on the handler too |
| PAYOUT_AGENT | `executeWithTimeLock` (handler) | `EXECUTE_TIME_DELAY_REQUEST` | Same, for the delayed path |
| BROADCASTER | `transfer(address,uint256)` | `EXECUTE_META_REQUEST_AND_APPROVE`, `EXECUTE_META_APPROVE` | Submit signed payouts and owner-signed approvals |
| OWNER | `transfer(address,uint256)` | `EXECUTE_TIME_DELAY_APPROVE`, `EXECUTE_TIME_DELAY_CANCEL`, `SIGN_META_APPROVE` | Review refunds |

Whitelist (guard batch): `transfer(address,uint256)` -> USDC only. `approve(address,uint256)` is
registered and USDC is whitelisted for it, but **no role holds any action on it** (on purpose, see
rejection (b)). PAYOUT_AGENT `0xcfb38793b94d02894736de035cb58d80947d3de5149f96e20a4961d5ea789cef` = `keccak256("PAYOUT_AGENT")`.

## Allowed vs rejected, and why

| Demo | Script | Who | Result on chain | Why |
| --- | --- | --- | --- | --- |
| Pay a tester USDC | `03-allowed-payout.ts` | agent signs + submits | **ALLOWED**: record `COMPLETED`, USDC `Transfer` event | USDC is whitelisted for `transfer`; PAYOUT_AGENT holds the signing action and BROADCASTER the submit action, on both the execution and handler selectors. |
| (a) Move WETH (`0x4200…0006`) | `04-rejected.ts` | agent | **REJECTED**, mined revert `TargetNotWhitelisted(WETH, 0xa9059cbb)` | The guard checks the token contract against the per-function whitelist. Only USDC is listed. |
| (b) `approve()` on USDC | `04-rejected.ts` | agent | **REJECTED**, mined revert `NoPermission(agent)` | Whitelisting is not permission. USDC is whitelisted for `approve`, yet no role holds any action on it. (Without the registration the error would be `ResourceNotFound` instead.) |
| Refund request | `05-refund-review.ts <customer> <usdc>` | agent | Record `PENDING`, nothing moves | Delayed path: `executeWithTimeLock` holds the transfer until the time lock passes and the owner decides. |
| Refund cancel | `05-refund-review.ts --cancel` | owner | `PENDING -> CANCELLED` | Owner holds `EXECUTE_TIME_DELAY_CANCEL`. |
| Early approve | `05-refund-review.ts --approve --force-early` | owner | **REJECTED**, mined revert `BeforeReleaseTime(release, now)` | The time lock is enforced on chain. |
| Refund approve | `05-refund-review.ts --approve` (after release) or `--approve-signed` | owner | `PENDING -> COMPLETED`, USDC moves | Direct approve needs the release time. A signed approval (owner signs, agent submits) skips the release time by Bloxchain design. |

Rejections are sent with an **explicit gas limit** (no estimation) after an `eth_call` of the
identical calldata decodes the custom error. The receipt is `reverted` and the BaseScan link shows
the failed transaction; the decoded error is stored next to it in `data/bloxchain.json`.

"Mined" is not "succeeded": the Account catches a failing token call and records `FAILED` while the
outer transaction still succeeds. Every script checks the inner record (`readInnerOutcomes` /
`waitForTransactionAndAssertInner`) and, for payouts, the USDC `Transfer` event.

## Time locks: how the model differs from a simple queue

- Policy changes (guard and role batches) use the one-signature meta-transaction path: owner signs,
  agent submits, applied in the same transaction. The Account's time lock does **not** delay them, so
  `02-configure.ts` needs no second `--approve` pass.
- The time lock applies only to the delayed path (refunds here). The official `BasicAccount` accepts
  1 to 90 days, so the shortest hold is **1 day** (`BLOX_TIMELOCK_SEC`, default 86400). A direct
  `--approve` therefore needs a real day of chain time. For a same-day demo: request, then `--cancel`
  (shows PENDING -> CANCELLED), request again, `--approve --force-early` (mined `BeforeReleaseTime`),
  then `--approve-signed` (owner co-signs, COMPLETED).

## Env vars

Put these in `.env.local` (or `.env`; both are gitignored). Private keys are never printed.

| Variable | Required for | Notes |
| --- | --- | --- |
| `BASE_SEPOLIA_RPC_URL` | optional | Default `https://sepolia.base.org`. Only the host is ever logged. |
| `BLOX_OWNER_PRIVATE_KEY` | 01, 02, 05 (cancel/approve) | Human owner EOA. Must send the mint itself. |
| `BLOX_AGENT_PRIVATE_KEY` | 01 (address), 02-05, the Nexora server | Agent EOA: Broadcaster + PAYOUT_AGENT. Pays gas for payouts and batches. |
| `BLOX_RECOVERY_ADDRESS` | 01 | Address only. Must differ from owner and agent. |
| `BLOX_ACCOUNT_ADDRESS` | 02-05, the Nexora server | Printed by `01-mint.ts`. |
| `BLOX_MAX_PAYOUT_USDC` | optional | Off-chain per-payout cap, default 10. |
| `BLOX_TIMELOCK_SEC` | optional, 01 only | 86400 to 7776000. |
| `NEXORA_DATA_DIR` | optional | Where `bloxchain.json` is written (default `./data`). |

## Run order

```bash
pnpm tsx scripts/bloxchain/00-gas.ts                     # balances; --eth-to-agent=0.002 splits gas from the owner
pnpm tsx scripts/bloxchain/01-mint.ts --dry-run          # read-only: RPC, catalog, contracts (no keys needed)
pnpm tsx scripts/bloxchain/01-mint.ts                    # mint; then set BLOX_ACCOUNT_ADDRESS
pnpm tsx scripts/bloxchain/02-configure.ts --check       # read-only: current policy, plan, readiness
pnpm tsx scripts/bloxchain/02-configure.ts               # guard batch + role batch, then readiness
pnpm tsx scripts/bloxchain/00-gas.ts --usdc-to-account=5  # owner moves Circle test USDC into the Account
pnpm tsx scripts/bloxchain/03-allowed-payout.ts 0xTester 0.5
pnpm tsx scripts/bloxchain/04-rejected.ts --simulate     # decode both refusals, send nothing
pnpm tsx scripts/bloxchain/04-rejected.ts                # mine both refusals
pnpm tsx scripts/bloxchain/05-refund-review.ts 0xCustomer 0.25
pnpm tsx scripts/bloxchain/05-refund-review.ts --status
pnpm tsx scripts/bloxchain/05-refund-review.ts --cancel
pnpm tsx scripts/bloxchain/05-refund-review.ts --approve [--force-early]
pnpm tsx scripts/bloxchain/05-refund-review.ts --approve-signed
```

Suggested `package.json` scripts (not added): `"blox:mint": "tsx scripts/bloxchain/01-mint.ts"`,
`"blox:configure": "tsx scripts/bloxchain/02-configure.ts"`, `"blox:pay": "tsx scripts/bloxchain/03-allowed-payout.ts"`,
`"blox:reject": "tsx scripts/bloxchain/04-rejected.ts"`, `"blox:refund": "tsx scripts/bloxchain/05-refund-review.ts"`.

If `pnpm tsx` / `pnpm exec tsx` stops with `ERR_PNPM_IGNORED_BUILDS` (esbuild, protobufjs build
scripts ignored by pnpm), either run `pnpm approve-builds` once (your call) or call the binary
directly: `./node_modules/.bin/tsx scripts/bloxchain/01-mint.ts --dry-run`.

`scripts/bloxchain/` and `src/lib/bloxchain/` each carry a `package.json` with `"type": "module"`:
`@bloxchain/sdk` is ESM-only and the scripts use top-level `await`.

Gas: the mint is sent from the owner with the catalog gas limit (16,777,216; about 16.3M used, about
0.0001 ETH at current Base Sepolia prices). Batches and payouts are sent by the agent. Keep about
0.001 ETH on each of owner and agent.

## Faucets

- Base Sepolia ETH: Coinbase Developer Platform faucet (sign in, then Onchain Tools > Faucet; 0.0001 ETH per claim, up to 0.1 ETH a day) or Alchemy (https://www.alchemy.com/faucets/base-sepolia). The whole live demo used about 0.00014 ETH of gas.
- Base Sepolia USDC: Circle faucet, https://faucet.circle.com (choose Base Sepolia), then transfer to the Account address.

## Evidence file and server API

Every script appends to `data/bloxchain.json`: account and official addresses, policy and readiness,
the current refund with its status history, and one event per on-chain action (kind, ALLOWED /
REJECTED label, actor, receipt status, decided outcome, tx hash, `https://sepolia.basescan.org/tx/<hash>`,
block, gas, decoded revert). `latest` keeps the newest event of each kind for the UI.

`src/lib/bloxchain/escrow.ts` (Node runtime only):

- `getBloxchainConfig()` returns public settings, or `null` when `BLOX_ACCOUNT_ADDRESS` / `BLOX_AGENT_PRIVATE_KEY` are missing.
- `payTesterEvm(to, amountUsdc)` returns `{ txHash, explorerUrl, status: 'success' | 'reverted', bloxTxId?, innerStatus?, reason? }`. Calls are serialized (EOA nonce and meta-tx signer nonce are sequential). It throws before sending if simulation fails (for example, policy not ready or escrow empty).
- `readBloxchainResults()` returns the evidence file or `null`.

## Honest notes and open points

- **Run end to end on Base Sepolia on 2026-12-06.** Account
  `0x24677144ADbA1C27B6D2753ddD3FBa4e56545470`. Every step in the run order above passed on its first
  live attempt, with the inner record checked each time. The 11 events (mint to signed refund
  approval) are on the HCS decisions topic `0.0.11758484`, sequences 5 to 15. The README's
  "Bloxchain on Base Sepolia" table has every BaseScan link.
- **No on-chain amount or recipient limit.** The guard checks the target contract, the function
  selector and the roles. It does not decode calldata, so PAYOUT_AGENT can send any amount of the
  escrow's USDC to any address. Real bounds: the escrow balance per run (fund only what the run
  needs) and the off-chain `BLOX_MAX_PAYOUT_USDC` cap in `payTesterEvm`.
- **The agent is both signer and Broadcaster.** Bloxchain's docs advise separate keys for signing and
  submitting. Nexora uses one agent key for both for simplicity (the contract allows it). A
  compromised agent key can drain the escrow's USDC, but cannot touch other tokens, call other
  functions, change the policy or skip a refund's time lock.
- Removing the agent: the owner can revoke the wallet from PAYOUT_AGENT and BROADCASTER with a
  role batch. The PAYOUT_AGENT handler grants are permanent while the role exists (handler schemas are
  non-revocable); removing the whole role clears them.
- Gas constants (`GOVERNED_TX_GAS` 1M, guard batch 2.2M, role batch 3.8M, inner call 300k) are
  generous limits. Measured: payout 506k, refund request 426k, signed approval 244k, cancel 122k,
  guard batch 1.45M, role batch 3.05M, mint 16.15M (of the 16.78M catalog limit).
- The Bloxchain Platform link printed by `01-mint.ts` (`https://bloxchain.app/workspace/84532/<account>`)
  is a guess at the URL pattern; Base Sepolia support in the Platform UI is unverified.
