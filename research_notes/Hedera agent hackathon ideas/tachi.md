# Tachi (tachibtc.com) as the side bounty: can we ship it in one day? (as of 2026-12-06)

Bottom line for the decision: Tachi's EVM is real and live on signet. Copy-paste docs show a full deploy, call and read loop. Two things make it a different job from a normal EVM chain:
1. **There is no `eth_*` JSON-RPC.** You deploy and call through `@tachibtc/tachi-sdk-ts`, signing with Schnorr and paying gas in sats from VTXOs. So Hardhat/Foundry can compile, but they cannot deploy. MetaMask and viem wallet clients don't work.
2. **You need a key that holds signet VTXOs before you can do anything.** I could not verify how to get them quickly: the faucet sits behind a Cloudflare challenge.

If funding works, a minimal qualifying slice takes about 4–6 focused hours. Few teams are likely to compete. One thing to check right away: Tachi's own site says the Agentic Market event ends **Dec 10, 23:59 IST**, not today.

---

## 1. What are SatVM, TAURUS, HATs and RIPs, and what are the Tachi Signet network details?

### Takeaway
Tachi is a CometBFT-style ledger of VTXOs (an Ark-like model) anchored to Bitcoin.
- **TAURUS** is the vault and signature scheme that brings BTC in.
- **SatVM** is the runtime layer. EVM is one runtime; Script is another.
- **HATs and RIPs** are the per-transaction and aggregated proofs that get anchored to Bitcoin L1.

Signet network details:

| Item | Value |
|---|---|
| EVM chain ID | `0x54434849` = 1413695561 ("TCHI") |
| Ledger chain ID | `tachi-signet-1` |
| RPC (custom REST) | `https://rpc-signet.tachibtc.com` |
| Explorer | `signet.tachibtcscan.com` |
| Gas | paid in sats from VTXOs; 1,000 gas = 1 sat at the minimum price |

### Cited Findings

**Definitions**
- Tachi describes its stack this way [tachibtc.com](https://tachibtc.com):
  - "TAURUS Signature Scheme": secure onboarding with distributed trust and self-custody.
  - "SatVM Modular Runtime": multiple runtimes (EVM, Wasm, Script) secured by Bitcoin.
  - "Hash Accumulated Txn Proofs (HAT)": verifiable receipts for every offchain transaction.
  - "Recursive Inclusion Proofs (RIPs)": aggregated proofs anchored to Bitcoin L1.
  - The flow: sats are onboarded via TAURUS, virtualized into VTXOs, each transaction generates proofs, the proofs are aggregated into a RIP, and the RIP is anchored to Bitcoin mainnet.
- The OP_Freedom hackathon page gives a primer [tachibtc.com/hackathon/op-freedom](https://tachibtc.com/hackathon/op-freedom):
  - TAURUS: native-BTC vaults with on-chain timelocks, like a Lightning channel without channel management, and with unilateral exit.
  - VTXOs are "an Ark-style model".
  - SatVM supports "EVM, SVM, Wasm, and ABCI".
  - x402 is described as "native-sat payment rails".
- How a TAURUS vault is built [docs: First VTXO in 30 Minutes](https://docs.tachibtc.com/vtxo-quickstart):
  - It is a P2TR address with a NUMS internal key.
  - Cooperative leaf: the user plus a 5-of-7 KDHT node quorum, with no timelock.
  - Exit leaf: the user alone after a 1008-block CSV timelock.
  - Getting spendable funds takes two steps. First, fund the vault on L1 (`depositToVault`). Second, broadcast a `DEPOSIT` TachiTx that registers the UTXO as a `vtxoId`.
- Finality stages run `… → epoch_closed → l1_anchored` [docs: API reference](https://docs.tachibtc.com/api-reference).
  - `getTransaction` options include `hat` (Hash-Anchored Timestamp proof) and `rip` (RIP payload).
  - A RIP proof can be checked against the node's epoch roots (`tachi_proofVerify`).

**Network**
- From the EVM docs [docs: EVM Smart Contracts](https://docs.tachibtc.com/evm):
  - EVM chain ID `0x54434849` ("TCHI"); Cancun rules (PUSH0, MCOPY, transient storage).
  - At most 1,000,000 gas per transaction.
  - RPC is `https://rpc-signet.tachibtc.com`; links go to `https://signet.tachibtcscan.com/tx/<hash>`.
  - Gas is paid in sats from your VTXOs. `gasPrice` is in millisats per gas, minimum 1, so 1,000 gas = 1 sat.
  - Unused gas comes back as a refund VTXO.
- Live probe, read-only, done 2026-12-06 (`curl https://rpc-signet.tachibtc.com/tachi_nodeInfo` and `/tachi_stats`):
  - `chain_id: tachi-signet-1`, `version: 0.39.0`, `evm_chain_id: 1413695561`.
  - EVM feature active since height 1,571,400; the `payment_requests` rule is active.
  - `bridge_settlement` is inactive.
  - Height about 2,100,406, 7 nodes, `total_transactions: 3944`, `vtxo_count: 1942`.
  - `/health` returns `{"status":"ok","validators":1}`.
- **Test funds:** the EVM guide says you need "a key that holds VTXOs. On signet you can deposit a few thousand sats." If the key comes from a `tb1p…` wallet, sign with the *tweaked* (BIP-86 output) private key [docs: EVM](https://docs.tachibtc.com/evm).
- `faucet.tachibtc.com/signet` returned a Cloudflare "Just a moment…" JS challenge to curl, so I could not read what it dispenses (live probe, 2026-12-06).
- `vault.tachibtc.com` returned HTTP 403 to curl.

### Inferences
- **Signet BTC first, or a vault first?** The docs only describe the deposit path: signet BTC goes to a TAURUS vault on L1, then a `DEPOSIT` TachiTx mints the VTXO. The likely easy path is faucet → TAURUS Vault web app or extension → deposit, then export or use that key. It could also be that the faucet credits VTXOs directly to a `tb1p` address. **Do this first, and ask in the Telegram right away.**
- Funding is small. A few thousand sats covers many deploys: the docs' ERC-20 deploy cost 615 sats.

### Gaps
- What the faucet actually dispenses (signet BTC vs. VTXOs), its limits, and whether it needs a vault or extension. It was blocked by Cloudflare.
- The meaning of `validators:1` in `/health` vs. `node_count: 7` in stats. Unclear.

---

## 2. What is in the npm @tachibtc packages and the Tachi MCP server? Are there existing x402 / ERC-8004 / ERC-8183 contracts to reuse?

### Takeaway
Four public npm packages. The EVM-relevant ones:
- **`@tachibtc/tachi-sdk-ts` 0.3.0** handles deploy, call and read.
- **`@tachibtc/tachi-mcp-server` 0.10.0** is very new (first published Nov 28). It has read tools plus "prepare" write tools.
  - The write tools need a hosted token approved by an operator.
  - Every write also needs owner approval in the Taurus Vault extension, so they are *not* fully autonomous.

I found no x402, ERC-8004 or ERC-8183 contracts or examples for Tachi. The team would write them from scratch. The only known deployed example is the docs' Counter.

### Cited Findings

**npm packages**
- The npm org lists 4 packages [npm registry search](https://registry.npmjs.org/-/v1/search?text=%40tachibtc&size=50):

  | Package | Latest | Published |
  |---|---|---|
  | `@tachibtc/tachi-sdk-ts` | 0.3.0 | 2026-11-04 |
  | `@tachibtc/tachi-mcp-server` | 0.10.0 | 2026-12-01 |
  | `@tachibtc/taurus-vault-core` | 0.4.1 | 2026-12-03 |
  | `@tachibtc/taurus-wallet-aggregator` | 0.4.5 | 2026-08-20 |

- `tachi-sdk-ts` has only 2 published versions [npm](https://registry.npmjs.org/@tachibtc%2Ftachi-sdk-ts).
  - On GitHub, "Staging -> main (r14 RPCs, payment request caps, EVM fixes)" was merged on 2026-12-03 [GitHub PR #99](https://github.com/tachibtc/tachi-sdk-ts/pull/99).
  - npm was last modified 2026-11-04, so the newest fixes may not be published.
- The quickstart says the `@tachibtc` packages "are on GitHub Packages" and need a GitHub token with `read:packages` [docs](https://docs.tachibtc.com/vtxo-quickstart). That is contradicted by them resolving from the public npm registry (see the npm links above).

**SDK EVM API** [docs: EVM](https://docs.tachibtc.com/evm)
- Main calls:
  - `TachiClient({ baseUrl })`
  - `evmAddressFromPubKey`
  - `buildDeployTx` / `buildCallTx`, `signEVMTx` (Schnorr signer callback), `sendEvmTx`, `evmTxHash`
  - `getEvmReceipt` (rejects until the transaction is mined; poll it)
  - `evmCall` (free, like `eth_call`)
  - `getEvmNonce`, `maxGasFeeSats`, `getEvmCode`, `getEvmStorage`, `getEvmAccount`
- Install: `npm install @tachibtc/tachi-sdk-ts @noble/curves viem solc`.
- The docs include a ready-made `sendEvm()` helper (simulate → size gas ×1.2 → pick VTXOs → sign → send → wait for receipt) and a full ERC-20 deploy-and-transfer example.

**MCP server** [npm README](https://registry.npmjs.org/@tachibtc%2Ftachi-mcp-server)
- **Read tools:**
  - `get_network_status`, `estimate_fees`, `get_balances`, `list_positions`, `get_activity`
  - `get_payment_status` / `verify_inclusion`, `get_latest_proof` / `verify_proof` (HAT/RIP)
  - `list_vaults`, `get_vault`, `get_watchtower_status`
  - `simulate_execution`, `read_contract_state`
  - `get_token_info`, `get_token_balance`, `list_token_transfers`, `list_token_holdings`
  - Local stdio mode exposes 24 read tools.
- **Write tools (hosted mode only):**
  - `prepare_payment`, `prepare_batch_payment`
  - `prepare_execution` (SatVM contract call or deploy, simulated first), `prepare_token_transfer`
  - `prepare_vault_open/deposit/exit`
  - `submit_*`, `create/pay_payment_request`, `schedule_payment`
  - Every write tool needs the owner's approval in the Taurus Vault extension (v1.3.0+). Approval links last 10 minutes.
- **Hosted access and limits:**
  - Request a token on the website; an operator approves it.
  - Default 120 calls/min; single-payment server cap 100,000 sats.
  - Local run: `TACHI_RPC_URL=https://rpc-signet.tachibtc.com TACHI_ACCOUNTS=<tb1p…> npx -y @tachibtc/tachi-mcp-server`, which needs Node 22+.
- The hosted signet MCP is up: `https://mcp-signet.tachibtc.com/healthz` returned `{"ok":true,"sessions":11}`. The site has a token-request form (live probe, 2026-12-06).
- The MCP server's first npm version is dated 2026-11-28, and 6 versions shipped by 2026-12-01 [npm](https://registry.npmjs.org/@tachibtc%2Ftachi-mcp-server).

**Reusable contracts**
- The docs' Counter is deployed at `0x44569176fb95c275d3f7334327f12c9c795fe850` on signet [docs: EVM](https://docs.tachibtc.com/evm).
- `remix.tachibtc.com` serves a page titled "Tachi IDE" (live probe, HTTP 200). Its contents load client-side and were not inspected.

### Inferences
- **The MCP write path is the wrong fit for a "fully autonomous agent" demo.** It needs operator-approved tokens and a human click per action. Two ways to use it anyway:
  - Use MCP **read** tools (`read_contract_state`, `get_payment_status`, `verify_proof`) as the agent's "verify on Bitcoin" step.
  - Present the human-approval flow explicitly as a safeguard. That fits the prize's "verifiable safeguards" wording.
- **Do the autonomous signing with the SDK and a raw test key.**
- Standard x402 libraries assume `eth_*` RPC plus EIP-3009 and a facilitator. On Tachi, build a custom 402 flow: the server returns payment requirements, the agent calls ERC-20 `transfer` (or a `pay(requestId)` contract) via the SDK, and the server verifies the receipt or logs with `getEvmReceipt` / `evmCall`. The prize text explicitly accepts "pays with a test ERC-20".

### Gaps
- No public list of contracts deployed on Tachi signet (a contracts page or verified-source browser) was found.
- No Tachi-specific x402, ERC-8004 or ERC-8183 example repos were found. The `tachi-mcp-server` and `daemon` repos are private: they are not in the public org listing, and the README references `tachibtc/daemon#136`.
- How the Tachi IDE (Remix) deploys: through the extension? Not verified.

---

## 3. How compatible is standard EVM tooling (Hardhat/Foundry/viem/ethers, Solidity versions, precompiles), and what are the quirks?

### Takeaway
Use standard tooling only for **compiling and ABI encoding**. Deploys and transactions must go through `tachi-sdk-ts`.
- Set `evmVersion: "cancun"`. Solidity 0.8.30+ defaults to Prague, which Tachi does not run.
- At most 1M gas per transaction.
- Contracts cannot hold native value (no `msg.value`).
- Reverted transactions are still applied and charged.
- `evmCall` is rate-limited to about 60/min per IP.

### Cited Findings
- **No standard JSON-RPC.** A live POST of `eth_chainId` to `https://rpc-signet.tachibtc.com/` returned `method not permitted: not in the common read-only set and no API key authorizes it`; `/evm` returned 404. The root POST is a Bitcoin JSON-RPC 1.0 proxy to bitcoind [docs: RPC reference](https://docs.tachibtc.com/rpc-reference).
- **Compile settings:** "Solidity 0.8.30 and later target Prague by default, and Tachi doesn't run Prague yet." Set `evm_version = "cancun"` in foundry.toml, or `evmVersion: "cancun"` in Hardhat. "You can also use bytecode from Foundry or Hardhat." viem encodes calldata; "ethers works too." [docs: EVM](https://docs.tachibtc.com/evm)
- **Keys and addresses:** the EVM address "is the standard Ethereum address of the same secp256k1 key"; `msg.sender` is that address. The SDK signs with BIP-340 Schnorr via `@noble/curves` [docs: EVM](https://docs.tachibtc.com/evm).
- **Quirks listed in the docs** [docs: EVM](https://docs.tachibtc.com/evm):
  - "A failed transaction still costs you. A reverted or out-of-gas transaction is still applied: its inputs are spent, its gas is charged and its nonce is used."
  - A successful broadcast (code 0) only means the transaction entered the mempool. Check the receipt's `status`.
  - "There's no native BTC inside contracts yet. Every balance reads zero, and any call or deploy that sends value fails."
  - Use `EVM_CHAIN_ID` (`0x54434849`) in EIP-712 domains.
  - "`evmCall` is rate limited per client IP (about 60 a minute)."
  - Sign with `getEvmNonce`. Don't sign with `next_nonce`, which is one higher.
  - The refund VTXO is not in `outputs`. It sits at the output index right after yours.
- The SDK repo documents a "16-Per-Sender Queued Nonce Cap" [GitHub PR #96](https://github.com/tachibtc/tachi-sdk-ts/pull/96). Its nonce docs say `next_nonce` is deprecated [issue #93](https://github.com/tachibtc/tachi-sdk-ts/issues/93).
- **Real signet costs at gasPrice 1** [docs: EVM](https://docs.tachibtc.com/evm):

  | Transaction | Gas | Fee |
  |---|---|---|
  | Counter deploy | 140,459 | 141 sats |
  | `increment()` | 45,187 | 46 sats |
  | ERC-20 deploy | 614,571 | 615 sats |
  | ERC-20 `transfer` | 52,408 | 53 sats |

- A known SDK bug is still open: `TachiClient` silently drops a path-prefixed `baseUrl` [issue #75](https://github.com/tachibtc/tachi-sdk-ts/issues/75). It doesn't matter if you use the bare RPC host.

### Inferences
- **Each VTXO-spending transaction consumes your VTXOs and returns change.** So send transactions **sequentially** from one key, re-fetching `spendable()` each time; don't run them in parallel. For two agents, use two funded keys, or fund agent B with the ERC-20 only (token balances live in contract storage, so B can't pay gas without its own VTXOs).
- **Fit to the 1M gas cap:** OpenZeppelin ERC-20 (about 615k) fits. Large contracts (a full ERC-8004 registry with URIs, OZ ERC-721 with extensions) could get close. Keep contracts lean.
- **A "rejected action" can be a reverted transaction**, which is applied and visible on the explorer with status ≠ 1, so it gives a tx link for the demo. It may be cleaner to have the guard contract *emit* `ActionRejected(reason)` without reverting. Then the explorer shows a successful transaction with the rejection event.
- **Possible ECDSA/Schnorr address quirk (unverified):** the SDK derives the EVM address from the x-only pubkey. If the contract design uses `ecrecover` with the agent's key (signed mandates), check that `viem privateKeyToAccount(key).address === evmAddressFromPubKey(xonly)`. Keys with odd y may differ.
- Precompiles: assume the standard Cancun set. Not documented.

### Gaps
- Which precompiles are supported (e.g., ecrecover, P256, KZG point eval) is not documented. Test `ecrecover` early if you use it.
- Contract size limit (EIP-170) and block gas limit: not stated beyond the 1M per-transaction cap.
- Whether the explorer supports contract source verification: not checked.

---

## 4. How mature are the docs and the project (GitHub activity, Telegram, known issues, outages)?

### Takeaway
- **The docs are good.** They are concise, copy-pasteable, with real costs and a "things to know" list.
- **The platform is very young.** EVM SDK support shipped Nov 4, 2026, and the MCP server was first published Nov 28, 2026.
- **Signet is lightly used.** It has about 3.9k transactions in total.
- **Engineering is active right now.** There were commits on Dec 1–5.
- **Little public footprint.** Web search finds nothing about Tachi, SatVM or HAT/RIP beyond its own sites.

### Cited Findings
- **Docs site:** Docusaurus at docs.tachibtc.com (mirrors tachibtc.github.io). Pages: Getting Started (TS and Go), First VTXO in 30 Minutes, Tutorial, EVM Smart Contracts, API Reference (TS and Go), RPC Reference, and Taurus Vault Core (overview, VTXO, payment requests, refund/exit, API) [sitemap](https://docs.tachibtc.com/sitemap.xml).
- **Public GitHub org** [GitHub API, org repos](https://api.github.com/orgs/tachibtc/repos):
  - `tachi-sdk-ts`: 4 stars, 10 open issues, pushed 2026-12-03.
  - `tachi-sdk-go`: pushed 2026-12-02.
  - Forks of `cometbft` (pushed 2026-12-05), `tendermint` and `btcd`.
  - No daemon or MCP repos are public.
- **SDK history** [GitHub commits](https://github.com/tachibtc/tachi-sdk-ts/commits/main):
  - Initial SDK 2026-04-26.
  - "feat: EVM deploy and call transactions" merged 2026-11-03.
  - "Staging -> main (EVM support, 0.3.0)" on 2026-11-04.
  - An external contributor's issues and PRs from 2026-10-24 (#71–#76: missing endpoints, typing mismatches, the baseUrl bug) are still open. The maintainers' own issues get merged within days.
- **Signet is up** and serving `x-tachi-height`. Node `sync_status: synced`, 6 peers (live probe, 2026-12-06). `total_transactions: 3944` all-time on signet (`/tachi_stats`).
- The OP_Freedom page links the builder Telegram `t.me/+hyoDQk1mUxxjMTgy` [tachibtc.com](https://tachibtc.com).
- David Chaum is listed as "Scientific Advisor for Tachi" [tachibtc.com](https://tachibtc.com).
- Searching "Tachi Bitcoin SatVM TAURUS vault HATs RIPs" returned no Tachi results, only unrelated vault material [WebSearch](https://eprint.iacr.org/2026/2466).

### Inferences
- Expect rough edges: SDK and daemon version skew (npm 0.3.0 vs. the r14 RPCs on main), new rate limits, and nonce queue caps. The docs flag most of the gotchas.
- With only about 3.9k signet transactions ever, there is little community Q&A to lean on. The Telegram is the support channel.

### Gaps
- Telegram responsiveness: I could not read the private group.
- Outage history or status page: none found.
- No third-party coverage (blogs, Medium/Mirror) was found.

---

## 5. What past hackathons did Tachi sponsor, what won, and how many teams will compete for this $1,750 prize?

### Takeaway
Tachi ran one earlier hackathon, OP_Freedom (Aug 15 – Sep 15, 2026): 11 bounties of $500 each in sats. It took place *before* EVM went live. I found no winners list.

Tachi's own site lists "Agentic Market" as running Dec 3 – **Dec 10, 2026 23:59 IST** and linking to ETHGlobal. That conflicts with "submissions close today": **verify on the ETHGlobal dashboard.**

Expect low competition. The tooling is non-standard and the ecosystem is tiny.

### Cited Findings
- **Tachi site data** (JS bundle on `tachibtc.com/hackathon`):
  - Agentic Market: summary "Build agents that buy, sell and settle in native sats on Tachi"; `registrationDeadline: 2026-12-02T22:30+05:30`, `startsAt: 2026-12-03T00:00+05:30`, `endsAt: 2026-12-10T23:59:59+05:30`, `externalUrl: https://ethglobal.com/events/agenticmarkets`.
  - OP_Freedom: Aug 15 – Sep 15, 2026 [tachibtc.com/hackathon](https://tachibtc.com/hackathon).
- **OP_Freedom details** [tachibtc.com/hackathon/op-freedom](https://tachibtc.com/hackathon/op-freedom):
  - Online, teams of 1–4, 3 tracks, 11 bounties at $500 each paid in sats.
  - Plus "$5,000 Follow-on Grants" and "$10,000 Contributor Roles".
  - Bounties included a TAURUS wallet, a BTC-backed stablecoin, yield, lending and an AI training-data marketplace.
- `ethglobal.com/events/agenticmarkets/prizes` returned HTTP 403 to automated fetch, so I could not read hacker counts, sponsor list or deadline.
- The EVM runtime only activated on signet at height 1,571,400, and SDK EVM support shipped Nov 4, 2026 [tachi_nodeInfo](https://rpc-signet.tachibtc.com/tachi_nodeInfo), [GitHub PR #87](https://github.com/tachibtc/tachi-sdk-ts/pull/87).

### Inferences
- This is Tachi's **first EVM-based bounty**, so there are no prior winners to pattern-match.
- My guess (no hard data) is single digits to low teens of serious Tachi submissions:
  - The non-standard deploy path (no MetaMask/Hardhat deploy) and the VTXO funding step filter out drive-by teams.
  - Signet's total activity is low.
- A clean, working end-to-end flow with explorer links plus a good README/security note probably places in the top 3, which pays $250–$1,000.

### Gaps
- OP_Freedom winners, and Agentic Markets registration and submission counts: not found.
- The authoritative ETHGlobal deadline. The Tachi site says Dec 10 IST; the team's info says today, 12:00pm EST.

---

## 6. How can a Hedera agent project include a Tachi part in the same story, and what is the minimal Tachi slice that still qualifies convincingly?

### Takeaway
The most natural story is **"one agent, two rails"**. The Hedera agent does its main work, and when it needs a BTC-specific service it pays or acts on Tachi under on-chain guardrails. The smallest convincing slice is two lean Solidity contracts on Tachi signet and one Node script driven by the same agent:
- A test ERC-20.
- Either a `PaidSignal` x402-style receipt contract, or a `SpendGuard` policy contract.

The script needs to show at least one allowed and one rejected (or 402 → paid → served) flow, with explorer links.

### Cited Findings
- Prize requirements (from the task brief): deploy a contract on Tachi Bitcoin Signet; demo a working end-to-end flow; give contract addresses plus successful transaction links on signet.tachibtcscan.com; a README section on autonomy, Tachi usage and what's mocked; and a security note.
- Inspiration (1) explicitly allows "pays with a test ERC-20".
- Inspiration (3) wants an allowed AND a rejected action enforced by a Tachi contract.
- Tachi frames itself around "402 payments with native satoshis, and verifiable AI actions onchain" [tachibtc.com](https://tachibtc.com).
- The docs' ERC-20 example plus the `sendEvm` helper cover deploy, transfer and balance reads end to end [docs: EVM](https://docs.tachibtc.com/evm).
- MCP read tools `read_contract_state`, `get_token_balance`, `get_payment_status` and `verify_proof` can let the agent independently verify Tachi state and Bitcoin anchoring [MCP README](https://registry.npmjs.org/@tachibtc%2Ftachi-mcp-server).

### Inferences: concrete designs (pick ONE)

**A. x402 BTC risk signal (best fit with a Hedera "agentic market" story; about 4–5h)**
- Contracts:
  - `TestUSD` ERC-20, using the docs' compact token or OZ (~615k gas OK).
  - `PaymentRouter.pay(bytes32 requestId, address payee, uint256 amount)`: `transferFrom` plus `emit Paid(requestId, payer, payee, amount)`, and an optional per-payer `maxPerCall` / `dailyCap` (the "spending limits" stretch).
- Server: Express `GET /btc-risk`.
  - Without proof: return `402` with `{chainId: 0x54434849, token, router, payee, amount, requestId}`.
  - With header `X-PAYMENT: <tachiTxHash>`: call `getEvmReceipt`, check the `Paid` log matches `requestId` and amount, then return the signal (mock or computed).
- Agent (the same LLM agent used on Hedera): gets the 402 → `approve` + `pay` via the SDK → retries with the tx hash → uses the signal in its Hedera decision.
- The receipt *is* the on-chain record (usage billing = summing the `Paid` logs).
- Qualifying transactions: token deploy, router deploy, approve, a pay, and optionally a pay rejected by `dailyCap`.

**B. Guarded agent wallet (simplest contract logic; about 3.5–4.5h)**
- `SpendGuard`:
  - `owner` sets `limitPerTx`, `dailyLimit` and `allowedTargets`.
  - The agent calls `execute(target, token, amount)`. It either transfers and emits `ActionAllowed`, or emits `ActionRejected(reason)`.
  - Alternatively, revert; the reverted transaction still shows on the explorer with failed status.
- The agent proposes two rebalances. One is within limits and goes to an allowlisted target; the other exceeds the limit or hits an unknown target. Show both transaction links.
- Story link: the Hedera agent manages the primary portfolio; Tachi is "where the BTC leg is guarded".

**C. ERC-8004-lite registry (most "discover & hire"-flavored, but more surface area; about 5–6h)**
- A minimal `AgentRegistry` (`register(capability, endpoint)`, `findByCapability`, `giveFeedback`), two agents, invoke, record feedback.
- Two agents need two funded keys. That doubles the funding risk.

**Narrative tie-ins**
- One identity across both chains. The same secp256k1 key gives the same 0x address on Hedera EVM and on Tachi, but verify the parity quirk from section 3.
- The agent's Hedera-side reputation or HCS log can reference the Tachi receipt tx hashes and RIP/HAT status (`get_payment_status` → `l1_anchored`). That gives "verifiable on Bitcoin" proof inside the Hedera story.

**Mocked vs. real (for the README)**
- Real: the Tachi contracts, payments and guards.
- Mocked: the signal content, the price feed, and the "rebalance target" contracts.
- The owner key sets limits.
- The agent key is a hot test key held in `.env`.

### Gaps
- Whether judges weigh the Taurus/vault/HAT/RIP primitives over plain EVM usage is not stated. The listed requirement is only "deploy a smart contract… E2E flow".

---

## 7. How many hours from zero to a deployed contract with a working end-to-end agent flow, and what are the biggest risks?

### Takeaway
About **4–6 hours** for one engineer with Claude Code, *if* a funded signet VTXO key arrives within the first hour. Treat funding as a go/no-go gate: if you can't deploy the docs' Counter within about 90 minutes, switch to ParticleCS.

### Cited Findings
- The docs' end-to-end path (compile → deploy → call → read → ERC-20 deploy/transfer) is fully copy-paste in TypeScript with `@tachibtc/tachi-sdk-ts`, viem and solc [docs: EVM](https://docs.tachibtc.com/evm).
- Funding needs VTXOs, obtained through a deposit flow [docs: EVM](https://docs.tachibtc.com/evm), [docs: First VTXO](https://docs.tachibtc.com/vtxo-quickstart). The faucet could not be inspected: it is behind Cloudflare.
- Failed transactions still cost sats and burn nonces. `evmCall` is limited to about 60/min/IP. The SDK caps queued nonces at 16 per sender [docs: EVM](https://docs.tachibtc.com/evm), [GitHub PR #96](https://github.com/tachibtc/tachi-sdk-ts/pull/96).

### Inferences: suggested timeline

| Step | Est. | Notes |
|---|---|---|
| 0. Get a funded key: faucet → Taurus Vault / extension → deposit, or ask in Telegram for VTXOs | 0.5–1.5h (**unknown**) | Go/no-go gate. Use the tweaked BIP-86 key if it comes from a `tb1p` wallet |
| 1. Scaffold: `npm i @tachibtc/tachi-sdk-ts @noble/curves viem solc`; paste the docs' `sendEvm` helper; deploy the Counter | 0.5h | Proves the toolchain works |
| 2. Write lean contracts (Foundry local tests, `evm_version="cancun"`) | 1–1.5h | Keep each deploy under about 800k gas |
| 3. Deploy script plus agent integration (402 server/client, or guard calls) | 1–1.5h | Run transactions sequentially; re-fetch VTXOs before each |
| 4. README (autonomy / Tachi usage / mocks), security note, explorer links, video | 1h | Can share the Hedera repo and video |
| **Total** | **~4–6h** | Plus Hedera main-track work in parallel |

**Biggest risks, in order:**
1. **Funding/onboarding:** the faucet's mechanics are unknown, and the Taurus vault or extension may be needed. The vault deposit path involves L1 signet confirmations (waiting on blocks) and a quorum co-signing step.
2. **The custom deploy path:** no Hardhat/Foundry deploy and no wallet clients. Claude Code must write against `tachi-sdk-ts`, whose npm 0.3.0 may lag the daemon (main had EVM fixes merged Dec 3).
3. **VTXO and nonce management:** parallel transactions fail, reverted transactions still charge, and there is the 16-nonce queue cap.
4. **Gas cap:** heavy contracts can exceed 1M gas per transaction.
5. **Young infrastructure:** about one month of EVM on signet, little community help, and a possible RPC or rate-limit hiccup during demo recording.
6. **Deadline ambiguity:** Dec 10 IST on Tachi's site vs. today on the brief.

### Gaps
- Faucet turnaround and whether it needs an L1 signet confirmation wait. Unknown.
- How responsive the Telegram is for unblocking funding late in the evening IST. Unknown.
