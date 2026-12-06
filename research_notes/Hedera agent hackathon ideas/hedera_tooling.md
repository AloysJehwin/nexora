# Hedera agent tooling and live DeFi: what can be built in one day (as of 2026-12-06)

Research window: about 15 minutes on 2026-12-06. Version numbers and dates come from the npm registry JSON, GitHub raw files, and live HTTP probes made today unless a note says otherwise. Anything marked "unverified" comes from prior knowledge and was not re-checked.

## 1. Hedera Agent Kit JS: version, plugins, framework adapters, execution modes

### Takeaway
The Agent Kit is now **v4**, split into scoped packages: `@hashgraph/hedera-agent-kit` 4.2.0 plus adapters, all published 2026-10-28. Core tools cover HBAR/HTS/HCS/ERC-20/721, scheduled transactions, allowances and queries. There are no built-in DeFi tools, so DeFi comes from third-party plugins. Many of those plugins still target the **old v3 `hedera-agent-kit` package**, which is the biggest integration trap.

### Cited Findings
- Current packages: `@hashgraph/hedera-agent-kit` **4.2.0** (2026-10-28), `@hashgraph/hedera-agent-kit-langchain` **2.1.0**, `@hashgraph/hedera-agent-kit-ai-sdk` **2.1.0** (Vercel AI SDK), `@hashgraph/hedera-agent-kit-mcp` **1.2.0**, `@hashgraph/hedera-agent-kit-elizaos` 2.1.0, `@hashgraph/hedera-agent-kit-adk` 2.1.0 (Google ADK), all published 2026-10-28. The scaffold CLI `create-hedera-agent` 0.1.6 (Next.js + WalletConnect) was last published 2025-10-29 — [npm registry search](https://registry.npmjs.org/-/v1/search?text=hedera-agent-kit&size=30); [npm @hashgraph/hedera-agent-kit](https://www.npmjs.com/package/@hashgraph/hedera-agent-kit)
- The old unscoped `hedera-agent-kit` package stops at **3.8.2** (2026-03-21). v4 has breaking changes and a migration guide (`docs/MIGRATION-v4.md`) — [npm hedera-agent-kit](https://registry.npmjs.org/hedera-agent-kit); [HAK README](https://github.com/hashgraph/hedera-agent-kit-js)
- v4 quick start:
  - Install: `npm install @hiero-ledger/sdk @hashgraph/hedera-agent-kit @hashgraph/hedera-agent-kit-langchain langchain @langchain/openai dotenv` (swap in `@langchain/anthropic` for Claude). Set `"type":"module"`.
  - Imports: `AgentMode` from `@hashgraph/hedera-agent-kit`, `allCorePlugins` from `@hashgraph/hedera-agent-kit/plugins`, `HederaLangchainToolkit` from the langchain adapter, and `createAgent` from `langchain`.
  - Wiring: `toolkit.getTools()` goes into the agent.
  - Env: `ACCOUNT_ID` and `PRIVATE_KEY`, with ECDSA as the default.
  - Run with `npx tsx index.ts`.
  - Source: [HAK README](https://github.com/hashgraph/hedera-agent-kit-js)
- Execution modes:
  - `AgentMode.AUTONOMOUS`: signs and submits with the operator key.
  - `AgentMode.RETURN_BYTES`: returns unsigned transaction bytes for HashPack/MetaMask (human in the loop).
  - `CUSTOM_EXECUTE_TX`: a pluggable `TransactionStrategy` signs and executes, e.g. TEE/MPC/KMS/HITL console.
  - `CUSTOM_RETURN_BYTES`: delegated-payer flows.
  - Source: [HAK README](https://github.com/hashgraph/hedera-agent-kit-js) / `docs/TRANSACTION_MODES.md`
- Core plugins and their tools ([HEDERAPLUGINS.md](https://github.com/hashgraph/hedera-agent-kit-js/blob/main/docs/HEDERAPLUGINS.md)):
  - Account: TRANSFER_HBAR, APPROVE/DELETE_HBAR_ALLOWANCE, TRANSFER_HBAR_WITH_ALLOWANCE, CREATE/UPDATE/DELETE_ACCOUNT, SIGN_SCHEDULE_TRANSACTION, SCHEDULE_DELETE.
  - Account queries: GET_ACCOUNT, GET_HBAR_BALANCE, GET_ACCOUNT_TOKEN_BALANCES.
  - Consensus: CREATE/UPDATE/DELETE_TOPIC, SUBMIT_TOPIC_MESSAGE, GET_TOPIC_INFO, GET_TOPIC_MESSAGES.
  - Token: CREATE_FUNGIBLE/NON_FUNGIBLE, MINT_*, ASSOCIATE/DISSOCIATE_TOKEN, UPDATE_TOKEN, AIRDROP_FUNGIBLE, token/NFT allowances, TRANSFER_NON_FUNGIBLE, GET_TOKEN_INFO, GET_PENDING_AIRDROP.
  - EVM: CREATE_ERC20, TRANSFER_ERC20, CREATE_ERC721, MINT_ERC721, TRANSFER_ERC721, GET_CONTRACT_INFO.
  - Misc: GET_TRANSACTION_RECORD, GET_EXCHANGE_RATE.
- Scheduled transactions: about 16 tools accept `schedulingParams`. The fields are `isScheduled`, `adminKey`, `payerAccountId`, `expirationTime` (ISO 8601) and `waitForExpiry`, which runs at expiry even without all signatures. Supported tools include TRANSFER_HBAR, token mints/transfers, SUBMIT_TOPIC_MESSAGE and the ERC-20/721 tools. **No swap tool is in that list** — [HEDERAPLUGINS.md](https://github.com/hashgraph/hedera-agent-kit-js/blob/main/docs/HEDERAPLUGINS.md)
- Hooks and policies ([HAK README](https://github.com/hashgraph/hedera-agent-kit-js); [HOOKS_AND_POLICIES.md](https://github.com/hashgraph/hedera-agent-kit-js/blob/main/docs/HOOKS_AND_POLICIES.md)):
  - Hooks and policies can run at four points: when parameters arrive, after normalization, before execution, and after submit.
  - Built-in examples: `HcsAuditTrailHook` (logs actions to an HCS topic), `MaxRecipientsPolicy` and `RejectToolPolicy`.
  - Example agents include "Audit Trail Agent", "Policy Enforcement Agent", "Return Bytes Agent", "MCP Server" and "Custom Signing Agent" (DEVEXAMPLES.md).
- Third-party plugins on npm ([npm search](https://registry.npmjs.org/-/v1/search?text=hedera-agent-kit&size=30)):
  - DeFi: `saucer-swap-plugin` 0.3.1 (SaucerSwap Labs, 2026-08-31), `hak-saucerswap-plugin` 2.1.1, `@bonzofinancelabs/hak-bonzo-plugin` 1.0.1 (2025-11-02), `hak-stader-plugin` 1.0.1, `hak-uniswap-plugin` 0.1.0, `@buidlerlabs/hak-memejob-plugin`.
  - Price data: `hak-pyth-plugin` 0.3.0, `chainlink-pricefeed-plugin` 1.0.5, `hedera-chainlink-plugin`, `coincap-hedera-plugin`.
  - Cross-chain: `hak-axelar-plugin`, `hak-layerzero-plugin`.
  - Identity/registry: `@hol-org/rb-hak-plugin` (Registry Broker), `hak-voicescape-plugin` (on-chain agent registry, mainnet), `@zkred/hedera-agentid-plugin`.
  - Payments: `hak-mppx-hedera-plugin` (Machine Payments Protocol, USDC), `@clawpay-hedera/hak-plugin` (discover/pay/rate agent tools via x402), `@pulsepay/adapter-hedera` (HAK v4 policy + HCS audit hook + x402 adapter).
  - Decision gate: `hak-jev-plugin` ("AI decision gate… HCS notarizes").
- **v3 vs v4 split in plugin READMEs:** `saucer-swap-plugin`, the Bonzo plugin, `@hol-org/rb-hak-plugin` and the Torch plugin all show `import { HederaLangchainToolkit, AgentMode } from "hedera-agent-kit"`, the v3 package. `hak-pyth-plugin` imports from `@hashgraph/hedera-agent-kit-langchain`, the v4 package — [saucer-swap-plugin](https://www.npmjs.com/package/saucer-swap-plugin); [bonzo plugin](https://www.npmjs.com/package/@bonzofinancelabs/hak-bonzo-plugin); [rb-hak-plugin](https://www.npmjs.com/package/@hol-org/rb-hak-plugin); [hak-pyth-plugin](https://www.npmjs.com/package/hak-pyth-plugin)

### Inferences
- For a one-day build, choose **v4 core plus the langchain or ai-sdk adapter**, and use v4 plugins where they exist. If a v3-only DeFi plugin is essential (for example `saucer-swap-plugin`), there are two choices. One is to pin the whole stack to `hedera-agent-kit@3.8.2`. The other is to copy the plugin's contract-call logic into a v4 `BaseTool`; hedera-skills includes an `agent-kit-v4-migration` skill for this. Do not mix the two packages in one toolkit.
- The MCP adapter (`@hashgraph/hedera-agent-kit-mcp`) means Claude Code itself can drive Hedera during development.
- `HcsAuditTrailHook` covers the "HCS decision audit trail" and "HCS ledger" bonus items almost for free.

### Gaps
- I did not read MIGRATION-v4.md, so the exact breaking changes (constructor and plugin-shape changes) are unverified.
- I did not check `hak-saucerswap-plugin` 2.1.1 for v3 vs v4 compatibility.

## 2. x402 on Hedera: Blocky402, packages, tokens, testnet

### Takeaway
x402 on Hedera is production-grade and simple today. The official `@x402/hedera` 2.33.0 (2026-12-01, x402 Foundation) implements the `exact` scheme on `hedera:testnet` and `hedera:mainnet` for HBAR and HTS tokens such as USDC. **Blocky402 runs public facilitators for both networks with no API key**, so nobody needs to self-host a facilitator.

### Cited Findings
- Packages: `@x402/hedera` **2.33.0** (2026-12-01), plus `@x402/core`, `@x402/fetch`, `@x402/evm` and `@x402/extensions`, all 2.33.0. The repo is x402-foundation/x402, at `typescript/packages/mechanisms/hedera` — [npm search](https://registry.npmjs.org/-/v1/search?text=x402%20hedera&size=20); [x402 repo](https://github.com/x402-foundation/x402/tree/main/typescript/packages/mechanisms/hedera)
- Package features ([@x402/hedera README](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/README.md)):
  - x402 v2 `exact` scheme on `hedera:mainnet` and `hedera:testnet`.
  - Pays in HBAR (`asset: "0.0.0"`, amounts in **tinybars**) or HTS fungible tokens (amounts in smallest units).
  - The facilitator pays network fees through `extra.feePayer`.
  - `aliasPolicy` defaults to `reject`.
  - Asset transfer methods: `cryptoTransfer` (the payer partially signs a TransferTransaction) and `transferExecutor` (a contract-held funds path).
- Snippets from the same README ([@x402/hedera README](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/README.md)):
  - Client: `createClientHederaSigner("0.0.x", PrivateKey…, {network:"hedera:testnet"})`, then `new x402Client().register("hedera:*", new ExactHederaScheme(signer))`.
  - Server: `new x402ResourceServer(facilitatorClient).register("hedera:*", new ExactHederaScheme({...}))`.
  - Facilitators must register **concrete** networks, not `hedera:*`.
- Default assets ([constants.ts](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/src/constants.ts); [defaultAssets.ts](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/src/defaultAssets.ts)):
  - USDC, 6 decimals: mainnet **`0.0.456858`**, testnet **`0.0.429274`**.
  - USDC is the default for `"$0.10"`-style prices.
  - Mirror nodes: `https://testnet.mirrornode.hedera.com` and `https://mainnet-public.mirrornode.hedera.com`.
- **Blocky402** ([blocky402.com](https://blocky402.com)):
  - Open-source (MIT) facilitator: "Testnet MVP Ready - Open Access, No API Key Required".
  - The hosted testnet covers Polygon Amoy, Solana Devnet and Hedera Testnet. The hosted mainnet covers Hedera Mainnet.
  - The site's Node example uses `wrapFetchWithPayment` (from `@x402/fetch`) plus `ExactHederaScheme` and `createClientHederaSigner` with an ECDSA key.
  - Its sample comment says HBAR is not a default asset, so the client must call `.setSpendControls({ allowedAssets:[{network, asset:'0.0.0', maxAmountPerPayment:'100000'}] })` or it refuses to pay. A settlement transaction ID looks like `0.0.<feePayer>@<secs>.<nanos>`.
- **Live endpoints probed today:**
  - `https://api.testnet.blocky402.com/supported` returns `hedera:testnet`, `exact`, feePayer **`0.0.7162784`**, `assetTransferMethods:["cryptoTransfer","transferExecutor"]`, executors `0.0.11141171`, `0.0.11223704`, `0.0.11426068` and `0.0.11712913`, and extension **`bazaar`**.
  - `https://api.blocky402.com/supported` returns `hedera:mainnet`, `exact`, feePayer **`0.0.10571514`**, and `bazaar` — [Blocky402 testnet /supported](https://api.testnet.blocky402.com/supported); [Blocky402 mainnet /supported](https://api.blocky402.com/supported)
- Hedera Skills `x402-payments` skill ([x402-payments SKILL.md](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/native-services-js/skills/x402-payments/SKILL.md)):
  - Flow: 402 + `PAYMENT-REQUIRED` header, then a retry with `PAYMENT-SIGNATURE` (legacy `X-PAYMENT` is still accepted), then verify, settle, and a `PAYMENT-RESPONSE` header.
  - Facilitator endpoints: `/supported`, `/verify`, `/settle`, `/health`.
  - The facilitator fee payer must be a funded **ECDSA** account.
  - `payTo` must be a Hedera account ID (`0.0.x`), **not an EVM address**.
  - Server setup: `new HTTPFacilitatorClient({url})`, then `server.initialize()`, which pulls the fee payer from `/supported`.
- Community x402-on-Hedera add-ons ([npm search](https://registry.npmjs.org/-/v1/search?text=x402%20hedera&size=20)):
  - `x402-hedera-upto` (usage-based "upto" scheme).
  - `x402-hedera-receipts` (signed offers and meter readings anchored to HCS).
  - `x402-hedera-mcp` (MCP server that pays "upto" invoices).
  - `@x402-guard/hedera` (HCS tamper-evident audit + mirror-node settlement re-check).
  - `uvd-x402-sdk` (Ultravioleta facilitator, "31 networks"; Hedera support not confirmed).
  - The HOL standards-sdk also uses `x402-axios` for Registry Broker credit purchases ([standards-sdk README](https://github.com/hashgraph-online/standards-sdk)).
- `scaffold-hbar` 1.1.1 (2026-11-16) ships an **`x402-pay-per-use`** template, run with `npx scaffold-hbar@latest -t x402-pay-per-use` — [npm scaffold-hbar](https://www.npmjs.com/package/scaffold-hbar)

### Inferences
- **The fastest path to "earn ≥1 payment" is an Express or Next.js route behind `x402ResourceServer` + `ExactHederaScheme` + `HTTPFacilitatorClient({url:"https://api.testnet.blocky402.com"})`.** The fastest path to "pay for an input" is the agent calling another x402 endpoint with `wrapFetchWithPayment`. Every settlement is a native transfer visible on HashScan for both the agent and the facilitator fee payer.
- Blocky402's `bazaar` extension is the x402 discovery catalogue. Listing a paid endpoint there plausibly counts toward the "discoverable via a directory" bonus. This is unverified, so check the Blocky402 docs for how to list.
- Mainnet revenue is technically one config switch: point at `api.blocky402.com` and use `hedera:mainnet`. It needs a mainnet agent account and real payers.

### Gaps
- I did not read the Blocky402 docs for bazaar listing, rate limits, or whether testnet USDC `0.0.429274` is accepted as well as HBAR. The /supported output does not list assets.
- I found no other hosted x402 facilitator confirmed to support Hedera.

## 3. Agent identity and discovery: HCS-10/11/14, HOL Registry Broker, ERC-8004, "UCP"

### Takeaway
- **ERC-8004 is deployed on Hedera Testnet at vanity addresses**, so registering an agent is a single EVM call.
- HOL's `@hashgraphonline/standards-sdk` 0.1.192 implements HCS-10 (agent-to-agent messaging), HCS-11 (profiles) and HCS-14 (UAIDs), plus a Registry Broker client.
- "UCP" in Hedera's prize text almost certainly means Google's **Universal Commerce Protocol**. Discovery there means a JSON manifest at `/.well-known/ucp`. I found no Hedera-specific UCP integration.

### Cited Findings
- ERC-8004 **Hedera Testnet**: IdentityRegistry **`0x8004A818BFB912233c491871b3d84c89A494BD9e`**, ReputationRegistry **`0x8004B663056A597Dffe9eCcC1965A193B7388713`**. These are the same addresses as Base Sepolia and Ethereum Sepolia. No Hedera mainnet row was seen — [erc-8004-contracts README](https://github.com/erc-8004/erc-8004-contracts)
- `@hashgraphonline/standards-sdk` latest **0.1.192** (2026-10-19). Canary branches show active work on HCS-14 resolvers, x402 payments, HCS-26/27 and agent-network subscriptions — [npm registry](https://registry.npmjs.org/@hashgraphonline/standards-sdk)
- The SDK README lists HCS-10 ("Trustless Peer-to-Peer Communication for Agents and AI") and HCS-11 ("Decentralized Profile and Identity Standard"). It includes `RegistryBrokerClient`, with UAID DNS TXT verification for HCS-14 (`uaid:aid:...;proto=a2a;nativeId=...`), plus demos `demo/registry-broker` and `demo/hcs-10`. A lighter client, `@hol-org/rb-client`, also exists — [standards-sdk README](https://github.com/hashgraph-online/standards-sdk)
- HCS-14 is a draft universal agent ID standard, network-agnostic, with a Hedera native ID form like `hedera:testnet:0.0.x` — [HOL HCS-14 docs](https://hol.org/docs/standards/hcs-14/) (from a search snippet; page not fetched)
- HOL Registry Broker lists its ERC-8004 networks as Base Sepolia and Ethereum Sepolia, with Base Mainnet "coming soon". Hedera is not listed there — [HOL blog: Launch an ERC-8004 agent on Registry Broker](https://hol.org/blog/launch-erc-8004-agent-hol-registry) (search snippet)
- `@hol-org/rb-hak-plugin` 0.1.1 exposes a `registry_broker_operation` tool (search, online agents, chat sessions by UAID) and defaults to `hedera:testnet`. Its README uses v3 `hedera-agent-kit` imports — [npm rb-hak-plugin](https://www.npmjs.com/package/@hol-org/rb-hak-plugin)
- UCP is Google's open agentic-commerce standard, launched January 2026 with Shopify, Etsy, Wayfair, Target and Walmart, alongside AP2 for payments — [scandiweb](https://scandiweb.com/blog/universal-commerce-protocol/); [Google Developers Blog](https://developers.googleblog.com/en/under-the-hood-universal-commerce-protocol-ucp/)
- How UCP discovery works ([Google UCP business profile](https://developers.google.com/merchant/ucp/guides/business-profile); [Shopify agent profiles](https://shopify.dev/docs/agents/profiles)):
  - Businesses publish a JSON manifest at **`/.well-known/ucp`** listing services (REST, MCP and A2A endpoints) and signing keys.
  - The business side selects the version.
  - Agents host their own profile and reference it in `meta.ucp-agent.profile` on MCP requests.
  - Spec versions seen: 2026-01-11 and 2026-08-25.

### Inferences
- **Cheapest identity bonus:** call `register(...)` on the ERC-8004 IdentityRegistry on Hedera testnet, using ethers/viem through the JSON-RPC relay (chain 296) and an ECDSA key. Point the agent URI at a JSON card that names the Hedera account and the x402 endpoints. Allow about 1 hour.
- **Cheapest discoverability bonus:** serve a static `/.well-known/ucp` manifest that points at the agent's MCP/REST/x402 endpoints (about 30 min), and list the endpoint in Blocky402's bazaar or HOL Registry Broker.
- HCS-10 full agent comms through standards-sdk is doable but larger, around 2–4 hours. Use it only if "earning from other teams' agents" needs a messaging channel.

### Gaps
- I did not see the ERC-8004 ABI or `register` signature for this deployment version; check the repo.
- I did not confirm whether HOL Registry Broker accepts Hedera-native (HCS-10/HCS-14) registrations for free on testnet, or its credit/x402 costs.
- I found nothing from Hedera defining exactly what "UCP" means in the prize text. The Universal Commerce Protocol reading is an inference.

## 4. DeFi actually live on Hedera testnet/mainnet

### Takeaway
- **SaucerSwap V2 is the only DeFi venue with clear, current testnet presence and an official agent plugin.**
- Bonzo (lending) has an official plugin that claims testnet support, but it is a year old.
- Stader HBARX has **no active testnet**.
- I found no on-chain limit-order book, perps venue or established prediction market. Those "ideas" have to be agent-side logic on top of swaps.

### Cited Findings
- SaucerSwap contract and token IDs ([hak-saucerswap-plugin README](https://www.npmjs.com/package/hak-saucerswap-plugin), citing [SaucerSwap deployments](https://docs.saucerswap.finance/developerx/contract-deployments)):

  | Network | Router (V1) | Router V2 | WHBAR token |
  |---|---|---|---|
  | Mainnet | `0.0.3045981` | `0.0.3949434` | `0.0.1456986` |
  | Testnet | `0.0.19264` | `0.0.1414040` | `0.0.15058` |
- Testnet router V2 `0.0.1414040` exists and is not deleted on the testnet mirror node (EVM `0x0000000000000000000000000000000000159398`, created Feb 2024) — [testnet mirror node](https://testnet.mirrornode.hedera.com/api/v1/contracts/0.0.1414040)
- `https://test-api.saucerswap.finance/tokens` returned HTTP 200 today. I checked only the status code. The plugin READMEs say the SaucerSwap REST API needs an `x-api-key` (`SAUCERSWAP_API_KEY`) — [hak-saucerswap-plugin](https://www.npmjs.com/package/hak-saucerswap-plugin)
- Official SaucerSwap Labs `saucer-swap-plugin` 0.3.1 (2026-08-31) ([saucer-swap-plugin](https://www.npmjs.com/package/saucer-swap-plugin)):
  - V2 swaps on mainnet and testnet, auto-selected from the client's ledger ID.
  - Tools: `list_saucerswap_tokens_tool`, `find_saucerswap_token_tool`, `list_saucerswap_pools_tool`, `get_swap_quote_v2_tool`, `swap_v2_tool`.
  - Amounts are in display units.
  - It warns that LLMs guess token addresses and hit `POOL_NOT_FOUND`, which is why the discovery tools exist.
  - The WHBAR **token ID is one higher than the contract ID**: `0.0.1456986` vs `0.0.1456985` on mainnet, `0.0.15058` vs `0.0.15057` on testnet. Using the contract ID breaks HBAR-funded swaps.
- `hak-saucerswap-plugin` 2.1.1 (community): swaps with slippage, quotes and price impact, add/remove liquidity, and farms. It exports `SAUCERSWAP_MAINNET` and `SAUCERSWAP_TESTNET` configs — [npm](https://www.npmjs.com/package/hak-saucerswap-plugin)
- Bonzo Finance (Aave v2-compatible lending), official plugin `@bonzofinancelabs/hak-bonzo-plugin` 1.0.1, **last published 2025-11-02** ([npm](https://www.npmjs.com/package/@bonzofinancelabs/hak-bonzo-plugin)):
  - Tools: `bonzo_market_data_tool`, `approve_erc20_tool`, `bonzo_deposit_tool`, `bonzo_withdraw_tool`, `bonzo_borrow_tool`, `bonzo_repay_tool`.
  - You must approve before deposit or repay.
  - Testnet and mainnet are chosen through `Client.forTestnet()/forMainnet()`.
  - The README carries a "USE AT YOUR OWN RISK" disclaimer.
- Stader HBARX plugin: mainnet staking contract `0.0.1027588`, HBARX `0.0.834116`. "Testnet deployment is no longer active on the current Hedera testnet environment" — [hak-stader-plugin](https://www.npmjs.com/package/hak-stader-plugin)
- Prediction market: `@torch-bet/hedera-torch-plugin` 0.1.2 exposes `TORCH_PLACE_BET_TOOL` for `TorchPredictionMarket.placeBet(targetTimestamp, priceMin, priceMax)`, payable in HBAR. Its README says it was built for a "Torch hackathon bot" and is "not published to npm yet", which contradicts the npm listing. The network and contract address are not given — [npm](https://www.npmjs.com/package/@torch-bet/hedera-torch-plugin)
- Other plugins: `hak-uniswap-plugin` 0.1.0 ("swap tokens through Uniswap permissionl…"), `@buidlerlabs/hak-memejob-plugin` (memecoin launchpad), and Axelar/LayerZero bridges — [npm search](https://registry.npmjs.org/-/v1/search?text=hedera-agent-kit&size=30)

### Inferences
- **Most reliable DeFi action for judges:** a SaucerSwap V2 swap on testnet, e.g. HBAR to testnet USDC or SAUCE. Do a manual test swap in the first hour to confirm a pool with liquidity exists. Testnet liquidity is probably thin, so expect high price impact and set slippage wide (unverified).
- A "SaucerSwap limit-order manager" or "smart DCA" works as an off-chain agent loop: read a price (Pyth/Chainlink/SaucerSwap quote), check guardrails, call `swap_v2_tool`, log to HCS. There is no native limit-order contract to call. HAK's scheduled-transaction support does not cover swaps.
- "Deposit/repay" on Bonzo testnet is attractive for the "liquidation guardian" idea, but liveness is unverified. Budget 30 minutes to test one deposit before committing.

### Gaps
- I did not verify live Bonzo testnet markets, LendingPool addresses, or whether the oracle is fresh.
- I did not verify which SaucerSwap testnet pools have liquidity today.
- I found no Hedera perps or established prediction market (Torch status unclear).

## 5. Price and data feeds (Pyth, Supra, Chainlink, mirror node, x402 data)

### Takeaway
Several data sources are available:
- Pyth: plugin plus on-chain pull oracle.
- Chainlink: Data Feeds plugins.
- Supra: push oracle, covered by a skill.
- CoinCap: plugin.
- The free mirror node REST API covers on-chain events.

The quickest live data is the off-chain plugins. On-chain oracle reads are needed only if a contract consumes the price.

### Cited Findings
- `hak-pyth-plugin` 0.3.0 ([npm](https://www.npmjs.com/package/hak-pyth-plugin)):
  - Tools: `pyth_list_price_feeds`, `pyth_get_latest_price`, `pyth_get_latest_prices` (e.g. `"BTC/USD"`).
  - Covers crypto, FX, equities and commodities, and returns `{success,…}`.
  - The README carries "Action required before 2026-08-18 — Pyth Core upgrade" and uses v4 imports.
- Hedera Skills `oracles` plugin ([Hedera Skills README](https://github.com/hedera-dev/hedera-skills); [pyth hedera-feeds.md](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/oracles/skills/pyth-price-feeds/references/hedera-feeds.md)):
  - `chainlink-data-feeds`: AggregatorV3 `latestRoundData` and staleness checks.
  - `supra-push-oracle`: `getSvalue`, millisecond timestamps, USDT-quoted pairs.
  - `pyth-price-feeds`: Hermes payload, payable `updatePriceFeeds`, `getPriceNoOlderThan`.
  - Chain IDs are 295 (mainnet) and 296 (testnet). `msg.value` on Hedera is in **tinybars**.
  - Pyth address source: [Pyth EVM addresses](https://docs.pyth.network/price-feeds/core/contract-addresses/evm). Price IDs: `https://hermes.pyth.network/v2/price_feeds`.
- Chainlink plugins `chainlink-pricefeed-plugin` 1.0.5 and `hedera-chainlink-plugin` 1.0.1, plus `coincap-hedera-plugin` 1.0.5 — [npm search](https://registry.npmjs.org/-/v1/search?text=hedera-agent-kit&size=30)
- Mirror node REST bases: `https://testnet.mirrornode.hedera.com` and `https://mainnet-public.mirrornode.hedera.com`, e.g. `/api/v1/contracts/{id}` returned live JSON today — [x402 constants.ts](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/src/constants.ts); [mirror node probe](https://testnet.mirrornode.hedera.com/api/v1/contracts/0.0.1414040)

### Inferences
- For "paying for its data via x402", no ready third-party x402-paywalled price or news feed on Hedera was found. The fast workaround is to stand up **your own** x402-paywalled "signal/news" microservice on Blocky402 and have the DeFi agent pay for it. That is a multi-agent bonus too.
- Self-payment does not count as non-builder revenue for the Profitable Agent track.
- Supra and Chainlink on-chain addresses for Hedera testnet must be pulled from provider docs. The skills deliberately do not hardcode them.

### Gaps
- I did not fetch Pyth, Chainlink or Supra Hedera testnet contract addresses. I also did not confirm whether `hak-pyth-plugin` reads Hermes off-chain or the on-chain contract.
- I found no hosted x402 news or price feed with Hedera payment.

## 6. Scheduled transactions (HIP-755/HSS) and multisig/threshold guardrails

### Takeaway
Native scheduled transactions are exposed in HAK through `schedulingParams` and the sign/delete tools. The Hedera Schedule Service system contract (`0x16b`, HIP-755/756/1215) lets Solidity schedule calls. Both work, but in-contract scheduling is a niche, time-consuming path for a one-day build.

### Cited Findings
- HAK has `SIGN_SCHEDULE_TRANSACTION_TOOL` and `SCHEDULE_DELETE_TOOL`. Its `schedulingParams` fields are `isScheduled`, `adminKey`, `payerAccountId`, `expirationTime` and `waitForExpiry`, available on about 16 mutation tools — [HEDERAPLUGINS.md](https://github.com/hashgraph/hedera-agent-kit-js/blob/main/docs/HEDERAPLUGINS.md)
- The Hedera Skills `system-contracts` plugin has an `hss-system-contract` skill for HSS at `0x16b`: scheduled HTS token creation, generalized scheduled contract calls, and signing schedules from contracts (HIP-755, HIP-756, HIP-1215). There is also an `hts-system-contract` skill for HTS at `0x167` — [Hedera Skills README](https://github.com/hedera-dev/hedera-skills)
- HAK's `CUSTOM_EXECUTE_TX` mode supports a HITL console or KMS/MPC signing strategy, and `RETURN_BYTES` supports wallet approval — [HAK README](https://github.com/hashgraph/hedera-agent-kit-js)
- `scaffold-hbar` has a `payments-scheduler` template — [npm scaffold-hbar](https://www.npmjs.com/package/scaffold-hbar)

### Inferences
- **Fast guardrail pattern:**
  1. Run HAK policies (max amount, allowed tools) before execution.
  2. Above a threshold, create the transfer as a **scheduled transaction** whose payer or treasury is a threshold-key account, e.g. 2-of-3 with agent, human and risk agent.
  3. A human or second agent signs it with `SIGN_SCHEDULE_TRANSACTION_TOOL`.
  This demonstrates the "multisig treasury agent" with native Hedera features in about 2–3 hours.
- Threshold keys use `KeyList` with a threshold in the SDK (prior knowledge, unverified here).

### Gaps
- I did not verify HIP-1215 network status on testnet or mainnet today.
- I did not check how HAK creates threshold-key accounts (CREATE_ACCOUNT_TOOL parameters).

## 7. Gotchas: IDs vs EVM aliases, association, faucet, relay, key types, fees

### Takeaway
Most lost hours come from five things:
- Key type: ECDSA vs ED25519.
- Using an EVM address where a `0.0.x` ID is expected.
- Missing token association.
- Tinybar units.
- WHBAR token ID vs contract ID.

All are avoidable if they are known up front.

### Cited Findings
- **Keys:** HAK supports ECDSA and ED25519, with ECDSA as the default. Use `PrivateKey.fromStringECDSA` or `fromStringED25519`. `fromString()` is deprecated. DER prefixes: ED25519 `302e…`, ECDSA `3030…`. The key type cannot be reliably inferred from the string — [HAK README](https://github.com/hashgraph/hedera-agent-kit-js)
- The x402 facilitator fee payer and the buyer wallet should be **ECDSA** — [x402-payments SKILL](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/native-services-js/skills/x402-payments/SKILL.md)
- **IDs vs aliases:** x402 `payTo` must be `0.0.x`, not an EVM address ([x402 SKILL](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/native-services-js/skills/x402-payments/SKILL.md)). The facilitator default `aliasPolicy: "reject"` may refuse alias or non-existent destinations ([@x402/hedera README](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/README.md)).
- **Association:** for HTS-asset payments `payTo` must be associated with the token. Tokens with custom fees are rejected under `transferExecutor` — [@x402/hedera README](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/README.md). HAK has `ASSOCIATE_TOKEN_TOOL` — [HEDERAPLUGINS.md](https://github.com/hashgraph/hedera-agent-kit-js/blob/main/docs/HEDERAPLUGINS.md)
- **Units:** x402 HBAR amounts are tinybars (1 HBAR = 1e8) and you should never use floats ([x402 SKILL](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/native-services-js/skills/x402-payments/SKILL.md)). EVM `msg.value` is tinybars ([pyth hedera-feeds.md](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/oracles/skills/pyth-price-feeds/references/hedera-feeds.md)). The SaucerSwap plugin takes display units ([saucer-swap-plugin](https://www.npmjs.com/package/saucer-swap-plugin)).
- **x402 client opt-in:** HBAR is not a default x402 asset, so `setSpendControls` is required — [blocky402.com](https://blocky402.com)
- **WHBAR:** the token ID is one higher than the contract ID — [saucer-swap-plugin](https://www.npmjs.com/package/saucer-swap-plugin)
- **SDK rename:** `@hashgraph/sdk` stopped at 2.81.0 (2026-03-13). `@hiero-ledger/sdk` is at 2.91.0 (2026-11-09), and the HAK v4 quick start installs `@hiero-ledger/sdk` — [npm @hashgraph/sdk](https://registry.npmjs.org/@hashgraph/sdk); [npm @hiero-ledger/sdk](https://registry.npmjs.org/@hiero-ledger/sdk); [HAK README](https://github.com/hashgraph/hedera-agent-kit-js). The x402 README also imports `@hiero-ledger/sdk` ([@x402/hedera README](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/README.md)), while the Torch plugin still uses `@hashgraph/sdk`.
- **Faucet:** a new portal testnet account (portal.hedera.com) is "automatically funded with 1000 HBAR". The web faucet is at `https://portal.hedera.com/faucet`, needs no portal account, and accepts an EVM address or account ID. A Faucet API page exists — [docs.hedera.com: Create an account](https://docs.hedera.com/hedera/getting-started-hedera-native-developers/create-an-account)
- **Node:** scaffold-hbar templates pin Node `>=22.23.4 <23` — [npm scaffold-hbar](https://www.npmjs.com/package/scaffold-hbar)

### Inferences
- Create **one ECDSA account per agent** in the portal and use it everywhere: HAK, x402 and EVM calls. That avoids the ED25519-vs-EVM split.
- Associate testnet USDC `0.0.429274` (and any swap output token) on each agent account in the first hour.

### Gaps
- Hashio JSON-RPC relay (`https://testnet.hashio.io/api`, chain 296) rate limits were not verified. From prior knowledge it is IP rate-limited and meant for development, so heavy polling should go to the mirror node instead.
- Per-day faucet limits were not verified.
- I did not verify current fee schedules (HCS message, transfer, contract call).

## 8. Hedera Skills for Claude Code and the Dec 2, 2026 workshop

### Takeaway
`hedera-dev/hedera-skills` is a Claude Code plugin marketplace (default branch `master`, last push 2026-09-03). It has 9 plugins covering Agent Kit plugin/hook/policy authoring and v4 migration, HTS/HCS/x402, oracles, system contracts (HTS/HSS), cross-chain, hiero-cli, a hackathon helper (PRD plus submission validator), a "harness" spec writer, and dev-workflow tooling. I found no page for the Dec 2, 2026 workshop.

### Cited Findings
- Install: `/plugin marketplace add hedera-dev/hedera-skills`, then `/plugin install agent-kit-plugin | system-contracts | oracles | cross-chain | native-services-js | hackathon-helper | hedera-harness | dev-intelligence`. Other agents use `npx skills add hedera-dev/hedera-skills` — [Hedera Skills README](https://github.com/hedera-dev/hedera-skills)
- Skills by plugin, from the repo tree ([hedera-skills repo](https://github.com/hedera-dev/hedera-skills)):

  | Plugin | Skills / contents |
  |---|---|
  | agent-kit-plugin | `agent-kit-plugin`, `agent-kit-hook`, `agent-kit-policy`, `agent-kit-v4-migration` |
  | native-services-js | `hedera-consensus-service`, `hedera-token-service`, `x402-payments` |
  | oracles | `chainlink-data-feeds`, `pyth-price-feeds`, `supra-push-oracle` |
  | system-contracts | `hts-system-contract`, `hss-system-contract` |
  | cross-chain | `axelar-gmp`, `ccip`, `layerzero-messaging` |
  | hiero-cli | `hiero-cli`, `create-community-plugin` |
  | hackathon-helper | `hackathon-prd`, `validate-submission` |
  | hedera-harness | `create-harness-spec`, `harness-spec-anatomy`, `review-harness-spec` |
  | dev-intelligence | commands `continue`, `debt`, `health`, `init`, `parallel`; post-edit hook |
- `validate-submission` scores a repo against 7 judging criteria, including Innovation (10%) and Feasibility (10%). It looks for Hedera SDK usage, HTS precompile `0x167`, mirror node calls and ecosystem integrations — [validate-submission SKILL.md](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/hackathon-helper/skills/validate-submission/SKILL.md)
- `scaffold-hbar` installs Hedera Skills by default (`npx skills add hedera-dev/hedera-skills --all`) unless `--skip-hedera-skills` is passed — [npm scaffold-hbar](https://www.npmjs.com/package/scaffold-hbar)
- An earlier Hedera workshop, "Vibe Code a Trustless AI Agent on Hedera", ran on Luma in May 2026 — [Luma](https://luma.com/zogqwytl) (search snippet)

### Inferences
- Install `native-services-js` (x402 + HCS), `agent-kit-plugin` (including the v4 migration skill), `oracles` and `hackathon-helper` right away. Run `validate-submission` before submitting.

### Gaps
- I found no public page, recording or slides for "Hedera x Claude Code: AI Skills for Hackathon Builders" (Dec 2, 2026). Its content can't be confirmed beyond what the skills repo provides. The ETHGlobal event page or Hedera's Discord would be the place to look.

## 9. Feasibility synthesis: fast paths and traps for about 12 hours with Claude Code

### Takeaway
x402 on Blocky402, HCS logging and testnet SaucerSwap swaps are all live, officially supported and documented. A one-day build should be assembled from those. Avoid anything that needs a v3/v4 plugin port, Stader testnet, in-contract HSS scheduling, a self-hosted facilitator, or an assumed limit-order or prediction-market venue.

### Cited Findings (building blocks, all verified above)
- Public x402 facilitators: `https://api.testnet.blocky402.com` (feePayer `0.0.7162784`) and `https://api.blocky402.com` (mainnet, feePayer `0.0.10571514`) — [testnet /supported](https://api.testnet.blocky402.com/supported); [mainnet /supported](https://api.blocky402.com/supported)
- `@x402/hedera` 2.33.0 client, server and facilitator APIs; testnet USDC `0.0.429274` — [x402 repo](https://github.com/x402-foundation/x402/tree/main/typescript/packages/mechanisms/hedera)
- HAK v4 with `HcsAuditTrailHook`, policies, scheduled transactions and a Vercel AI SDK adapter — [HAK README](https://github.com/hashgraph/hedera-agent-kit-js)
- SaucerSwap V2 testnet router `0.0.1414040` and the official plugin — [saucer-swap-plugin](https://www.npmjs.com/package/saucer-swap-plugin)
- ERC-8004 IdentityRegistry on Hedera testnet `0x8004A818BFB912233c491871b3d84c89A494BD9e` — [erc-8004-contracts](https://github.com/erc-8004/erc-8004-contracts)
- `npx scaffold-hbar@latest -t x402-pay-per-use` template — [npm scaffold-hbar](https://www.npmjs.com/package/scaffold-hbar)

### Inferences
**Fast paths (each can be wired in roughly 1–4 hours):**
1. **Paid agent service, for the Profitable Agent track (about 3–4 h).**
   - Run an Express/Next route gated by `x402ResourceServer` + `ExactHederaScheme` + `HTTPFacilitatorClient({url: Blocky402 testnet})`. Price it in HBAR tinybars or testnet USDC.
   - The agent answers with an LLM (Claude) and pays for one input via `wrapFetchWithPayment`. That input could be another team's x402 endpoint or your own data microservice.
   - Log each revenue and cost row with an HCS `SUBMIT_TOPIC_MESSAGE` (or `HcsAuditTrailHook`).
   - Show the ledger as HashScan links to the account and topic.
   - Optionally flip to mainnet with `api.blocky402.com`.
2. **SaucerSwap decision agent, for the DeFi track (about 3–5 h).**
   - Stack: HAK v4 + ai-sdk/langchain, `hak-pyth-plugin` (v4) for live prices, and SaucerSwap V2 swaps on testnet.
   - For the swaps, either pin to v3 to use `saucer-swap-plugin` directly, or wrap a direct `ContractExecuteTransaction` to router `0.0.1414040` as a v4 tool.
   - Guardrails: max notional per trade, an allow-listed token set and a cooldown, as HAK policies or a pre-check.
   - Log every decision with its rationale to HCS before execution.
   - This covers trade, live data, guardrails and audit trail.
3. **Smart DCA / limit-order manager as an off-chain loop (+1–2 h on top of #2).** Use a cron or interval loop that compares the price to a target and calls the swap, logged to HCS. Do not look for an on-chain order book.
4. **Agent pays for its data via x402 (+1 h).** Wrap a news or price-signal fetcher as a second agent behind x402. The DeFi agent pays it per call, which also earns the multi-agent bonus.
5. **Identity and discovery add-ons (about 0.5–1.5 h total).**
   - Register on the ERC-8004 IdentityRegistry on Hedera testnet (one EVM call via the relay, ECDSA key).
   - Serve `/.well-known/ucp` JSON listing your MCP/REST/x402 endpoints.
   - Optionally register on HOL Registry Broker or the Blocky402 bazaar.
6. **Multisig treasury guardrail (about 2–3 h).** Large transfers become scheduled transactions on a threshold-key treasury, and a second agent or human co-signs through `SIGN_SCHEDULE_TRANSACTION_TOOL`.

**Traps (look easy, can eat the day):**
- Mixing v3 third-party plugins (`hedera-agent-kit` imports: saucer-swap-plugin, Bonzo, rb-hak-plugin, Torch) with the v4 `@hashgraph/hedera-agent-kit` core. Pick one major version early.
- Self-hosting an x402 facilitator or using `transferExecutor` / smart-account payments. Use Blocky402 and plain `cryptoTransfer`.
- Stader HBARX on testnet, which is dead per the plugin README.
- Bonzo lending flows (approve, deposit, borrow, repay, plus oracle and health factor) on an unverified testnet. Test before committing.
- Assuming a native limit-order, perps or prediction-market venue exists. None was found, and Torch's status is unclear.
- HSS in-contract scheduling (HIP-755/1215) from Solidity. It is powerful but new; use SDK scheduled transactions instead.
- ED25519 portal keys with EVM tooling or x402. Use ECDSA everywhere.
- Passing EVM addresses where `0.0.x` IDs are needed, forgetting token association, mixing up tinybar and display units, and using the WHBAR contract ID instead of the token ID.
- Letting the LLM guess token addresses, which causes `POOL_NOT_FOUND`. Use the discovery and quote tools or a hardcoded allow-list.
- "Earning from non-builder counterparties" needs real external payers. Line up other teams' agents or testers early. Self-funded payments likely won't count.
- Mainnet with real funds: it needs HBAR/USDC and a SaucerSwap API key, and adds risk. Do it only after testnet works end to end.

### Gaps
- Testnet liquidity for specific SaucerSwap pools, Bonzo testnet liveness, Blocky402 bazaar listing steps, and Hashio limits all need a quick hands-on check in hour 1.
