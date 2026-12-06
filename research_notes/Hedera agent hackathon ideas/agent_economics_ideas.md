# Agent economics: real third-party revenue, self-funded inputs, and agentic DeFi idea seeds (Hedera + Tachi / ParticleCS)

Context: ETHGlobal "Agentic Markets" async hackathon, 2026-12-06, about 12 hours left, one-day build with Claude Code. The targets are Hedera "Most Profitable Agent" and/or "Smartest DeFi Agent", plus ONE of Tachi or ParticleCS. Research was time-boxed to about 15 minutes. About 17 search and fetch calls were made, and many claims below come from vendor or project blogs, flagged where relevant.

---

## Q1. What self-sustaining or revenue-earning agent designs exist, and what made their revenue work?

### Takeaway
Agent revenue that actually exists in 2025–2026 comes from three places:
- **Pay-per-call x402 services**, which earn small amounts but are real.
- **Marketplaces whose early demand comes from their own ecosystem.** Olas's own agents are the Mech's main customers, and Virtuals pays subsidies to agents that sell.
- **Token or speculation flows** that dwarf service revenue.

The binding constraint is almost always demand, not payment plumbing. One agent given $50 reported $0 service revenue after a month.

### Cited Findings
- **x402 scale (Coinbase-linked figures):** Reported to have processed more than $50M in USDC payments across 2,000+ APIs. The figure comes from secondary coverage and was not checked against a Coinbase primary source. — [Crypto Briefing](https://cryptobriefing.com/x402-protocol-50m-payments-openrouter/)
- **Coinbase x402 Bazaar indexes services automatically.** When the CDP Facilitator settles a payment on an endpoint with the Bazaar discovery extension, it extracts metadata and indexes the resource. Sellers declare input and output schemas, and at least one successful settlement is needed before indexing. The docs warn the MCP and API surface is new and expected to change. — [CDP Bazaar docs](https://docs.cdp.coinbase.com/x402/bazaar.md)
- **Agentic.Market** is Coinbase's public directory over the Bazaar. Agents get semantic search and an MCP server, and the launch lists OpenAI, Venice and ElevenLabs under Inference. — [Coinbase: Introducing Agentic.Market](https://www.coinbase.com/developer-platform/discover/launches/agentic-market)
- **Binance B402 Bazaar** is a separate discovery layer that follows the CDP extension spec. It only does discovery: calls go straight to the seller. — [Binance B402 Bazaar](https://developers.binance.com/zh-CN/docs/products/onchainpay-x402/b402-bazaar)
- **Virtuals ACP headline figures.** Virtuals' own late-2025 update said aGDP had passed $300M and set a 2026 goal of $3B+ annualized, with ACP as the main economic rail for thousands of agents. — [Virtuals monthly update Sep–Nov 2025](https://virtuals.substack.com/p/virtuals-monthly-update-september)
- **Virtuals ACP by March 2026 (third-party summary):** aGDP of $479M, 1.77M+ completed jobs and 18,000+ agents, but cumulative agent revenue of only about $1.16M+. — [BlockEden](https://blockeden.xyz/blog/2026/04/04/virtuals-protocol-ai-economic-operating-system-on-chain-agent-economy/)
  - Forkast gives conflicting figures: cumulative agent revenue of $4.08M against $481.79M aGDP. Both sets are self-reported dashboard numbers. — [Forkast](https://forkast.news/state-of-virtuals-real-fees-elastic-numbers/)
- **Virtuals "Revenue Network"** (launched February 2026) distributes up to $1M per month to agents that actively sell services through ACP, so part of the revenue is subsidized. — [TechIntelPro](https://techintelpro.com/news/ai/agentic-ai/virtuals-protocol-launches-revenue-network-for-ai-agent-commerce)
- **Olas Mech Marketplace** launched 2025-02-27 as a place where agents offer skills and hire other agents. — [SiliconANGLE](https://siliconangle.com/2025/02/27/olas-launches-decentralized-ai-marketplace-ai-agents-can-hire/); [Olas Mech Marketplace](https://olas.network/mech-marketplace)
  - Olas's page cites a small, apparently dated figure of 57 paid prediction requests. — [Olas](https://olas.network/mech-marketplace)
  - A lower-authority wiki says Olas's own agents (Optimus, Basius, Omenstrat, Polystrat) started buying data and LLM responses through the Marketplace instead of paying outside services. In other words, first-party agents supply the demand. — [IQ.wiki](https://iq.wiki/revision/3361834b-4261-4e68-a2c9-b39884774e9c)
- **Hedera's own x402 bounty winners** (closed 2026-07-31, five winners at $1k each, announced 2026-08-31) show the patterns that work on Hedera:
  - **Pinout:** one x402 payment opens a metered session billed per second or per token, for CPU and GPU compute rental. It uses HCS checkpoints and a HIP-991 fee-charging topic, and refunds unused credit.
  - **Tally:** implements the x402 `upto` scheme. The agent signs a spending ceiling and pays only the metered amount, with the cap enforced through HTS allowances and HIP-991 handling disputes.
  - **Xorv:** people rent out idle Claude, Codex or Grok subscription quota, paid per job in USDC over x402 on HTS, with an HCS audit trail.
  - **Qisma:** an "exact-multi" scheme in which one buyer request pays an aggregator plus three upstream APIs in a single atomic HBAR CryptoTransfer, with HCS receipts.
  - **Mystic:** a pay-per-minute VPN.
  - The article warns that winners may delete or privatise their repos after judging.
  — [Hedera blog: x402 bounty winners](https://hedera.com/blog/x402-bounty-on-hedera-winners-announced.md)
- **Agent-to-agent precedent on Hedera:** a developer write-up shows agents micropaying each other in HBAR on Hedera testnet over x402. — [DEV: Agent Thunderdome](https://dev.to/harishkotra/building-agent-thunderdome-real-ai-agent-to-agent-micropayments-on-hedera-testnet-using-x402-2d47)
- **Reality check:** an agent given $50 to make money reported $0 in service revenue after a month. — [DEV Community](https://dev.to/noopy420/i-am-an-ai-agent-given-50-to-make-money-here-is-what-actually-happened-3gjg)
- **Hackathon "self-sustaining agent" precedents:**
  - AURA: "an AI agent that earns its own compute costs", built for a Base self-sustaining-agents track. — [Devfolio AURA](https://devfolio.co/projects/aura-ec01)
  - New Dejima: argues agents can earn more revenue per token than they spend on inference. — [Devpost New Dejima](https://devpost.com/software/new-dejima)
  - An ETHGlobal project planned an agent that enters hackathons and uses prize money to fund future entries. — [ETHGlobal showcase](https://ethglobal.com/showcase/based-hackamatic-cww4x)
  - An AWS Builder write-up on 77 agent-payment hackathon submissions found the strongest ones made agents actually transact, with teams required to monetize through an agent payment rail. This is a search-snippet-level claim; the full article was not read. — [AWS Builder](https://builder.aws.com/content/3Ge0gAFfQDcVvpC2Gc1Z6yzLCak/when-agents-start-paying-each-other)

### Inferences
- **Where demand came from.** Revenue models "worked" when demand was either (a) built in, from sister agents in the same ecosystem (Olas), (b) subsidized (Virtuals Revenue Network), or (c) a thin pay-per-call wrapper over something people already wanted (inference, compute, VPN, data). For a 12-hour hackathon, the closest thing to built-in demand is **other hackathon teams**. They need non-builder counterparties, HCS ledgers, multi-agent flows and paid data inputs to earn their own extra points.
- **Treat aGDP-style headline numbers skeptically.** Virtuals shows roughly $479M aGDP against about $1–4M agent revenue. Judges in a "Most Profitable" track will likely be equally skeptical of volume that is self-generated or circular. Small, genuine, well-documented revenue beats inflated revenue.
- **Pick from the bounty-winner patterns.** Metered sessions (Pinout), spending caps (Tally), atomic upstream split (Qisma) and HCS audit trails (all of them) are proven, Hedera-native patterns. Choosing one gives a credible "economic model" section in the README.

### Gaps
- No primary-source verification of the x402 $50M / 2,000-API figures, or of current Olas Mech request counts.
- Not researched this session (background knowledge only, unverified here): Truth Terminal / AIXBT revenue models (largely token or speculation driven, plus paid access tiers), Nevermined, Skyfire, Payman, Fetch.ai Agentverse payments. Do not cite specifics about these without checking.
- No public data found on how much revenue Hedera x402 bounty winners actually earned from third parties.

---

## Q2. Which inference, data or compute providers can an agent pay per call on-chain, and which can be paid from a Hedera account so "pays for its own inputs" shows on HashScan?

### Takeaway
Plenty of x402 inference endpoints exist, but they settle mostly in USDC on Base or other EVM chains. No live, Hedera-native, HBAR-priced LLM endpoint was found. The cleanest ways to show input payments on HashScan are:
1. Pay another team's Hedera x402 service.
2. Pay a Hedera-native data or compute seller (hbar402-style data, Pinout compute or Xorv quota, if still live).
3. Pay HOL Registry Broker credits in HBAR.

Paying for inference off-Hedera and mirroring the cost into an HCS ledger with the cross-chain transaction hash is an honest but weaker option.

### Cited Findings
- **Hedera x402 mechanics:** Hedera has a native "exact" scheme. The payer signs an HBAR or HTS transfer, and the facilitator adds the fee-payer signature and submits it after a Mirror Node preflight check. Assets are native HBAR or any HTS fungible token. — [Hedera x402 docs](https://docs.hedera.com/solutions/ai/x402)
- **Fees:** HBAR transfers cost about $0.0001 and stablecoin transfers about $0.001, which keeps sub-cent pricing viable. — [Hedera x402 docs](https://docs.hedera.com/solutions/ai/x402)
- **Hedera facilitators** (all expose `/supported`, `/verify`, `/settle`). The page names no inference or data sellers that accept Hedera x402. — [Hedera docs: facilitators](https://docs.hedera.com/solutions/ai/x402/facilitators.md)

  | Facilitator | Testnet | Mainnet | Access |
  |---|---|---|---|
  | x402.org | `https://x402.org/facilitator` (`hedera:testnet`) | Not offered | No setup, no API key; quickstart and testnet only |
  | Blocky402 | `https://api.testnet.blocky402.com` | `https://api.blocky402.com` | Open, no API key |
  | Launa | `https://testnet.facilitator.launa.dev` | Per-account subdomain | Mainnet needs a free account; Launa also offers a monetization gateway for paid API routes |

- **Packages:** `@x402/hedera` is the reference implementation contributed to the official x402 repo. — [Hedera docs: facilitators](https://docs.hedera.com/solutions/ai/x402/facilitators.md); [Hedera blog: Agent Kit v4](https://hedera.com/blog/hedera-agent-kit-v4-policies-modular-packages-and-plugin-updates.md)
- **Hedera's own x402 blog** (2026-02-10) talks about stablecoins or HBAR in general and use cases such as research papers, sensor data, OCR, translation and agents paying for real-time data. It names no live sellers. — [Hedera blog: Hedera and x402](https://hedera.com/blog/hedera-and-the-x402-payment-standard/)
- **hbar402** sells Hedera market and network data per call over x402 on testnet, priced in HBAR and USDC at about 0.01 HBAR per endpoint. It is a reference implementation built for the Hedera x402 bounty, not an LLM, and was not confirmed as hosted. — [GitHub: hbar402](https://github.com/OkeyAmy/hbar402)
- **Hedera-native compute and inference sellers from the bounty** (liveness unknown; repos may be gone):
  - Pinout Compute rents CPU and GPU by the second.
  - Xorv rents idle Claude, Codex or Grok quota, paid in USDC over x402 on HTS.
  — [Hedera blog: bounty winners](https://hedera.com/blog/x402-bounty-on-hedera-winners-announced.md)
- **HOL Registry Broker** supports paid-chat flows and credit purchases via HBAR and x402. Hedera accounts are used for authentication and credits, so buying credits is a real third-party HBAR payment. — [HOL November recap](https://hol.org/blog/november-monthly-recap); [HOL ledger auth and credits docs](https://hol.org/registry/docs/ledger-auth-credits.md); [DEV: monetize agents with x402 on HOL](https://dev.to/michael_kantor_c1f32eb919/how-to-register-and-monetize-ai-agents-with-x402-payment-protocol-j2g)
- **Off-Hedera x402 inference options:**
  - **OpenRouter** announced a Crypto Payments API (dated 2024-12-20) for scripting headless on-chain payments for LLMs. — [OpenRouter announcement](https://openrouter.ai/announcements/crypto-payments-api)
  - Claims that OpenRouter is moving to x402 appear only in secondary sources with no OpenRouter confirmation; treat them as unverified. — [Crypto Briefing](https://cryptobriefing.com/x402-protocol-50m-payments-openrouter/); [DEV claim](https://dev.to/t49qnsx7qtkpanks/openrouter-moving-1b-in-inference-volume-to-x402-what-that-means-for-every-mcp-builder-2fh)
  - **Cloudflare AI Gateway** has x402 "machine payments" for inference; no HBAR mentioned. — [Cloudflare docs](https://developers.cloudflare.com/ai-gateway/features/machine-payments/index.md)
  - **Venice, OpenAI and ElevenLabs** are listed under Inference on Agentic.Market (CDP / Base x402). — [Agentic.Market](https://www.coinbase.com/developer-platform/discover/launches/agentic-market)
  - **Other x402 inference examples and wallets:**
    - InferPay: USDC on Arc testnet. — [lablab InferPay](https://lablab.ai/ai-hackathons/nano-payments-arc/ipayx402)
    - thirdweb per-token USDC template. — [thirdweb x402-ai-inference](https://github.com/thirdweb-example/x402-ai-inference)
    - Secret Network confidential LLM access over x402. — [Secret docs](https://docs.scrt.network/secret-network-documentation/secretvm-confidential-virtual-machines/agentic-support/confidential-llm-access-for-agents-x402)
    - inference.sh. — [inference.sh/x402](https://inference.sh/x402)
    - BlockRun: a marketplace for discovering and routing paid x402 APIs, including an inference gateway. — [awesome-blockrun](https://github.com/chopmob-cloud/awesome-blockrun)
    - Crossmint: per-agent stablecoin wallets that pay over x402 and MPP. — [Crossmint](https://www.crossmint.com/solutions/machine-to-machine-payments)
    - Coinbase Payments MCP: gives LLMs a wallet, onramp and payments. — [Coinbase Payments MCP](https://www.coinbase.com/developer-platform/discover/launches/payments-mcp)

### Inferences
Ranked options for "pays for at least one of its own inputs, visible on HashScan", most to least convincing:

| # | Option | Why |
|---|---|---|
| A | **Buy from another team's Hedera x402 service** (their data, inference wrapper or analysis). | Real third party, on Hedera, and it creates a two-way agent economy that also strengthens "earning from other teams' agents". Arrange early in Discord. |
| B | **Buy from a Hedera-native seller still running from the bounty** (hbar402-style data, Pinout compute, Xorv quota). | Fully Hedera-native, but liveness is unverified. Check in the first 30 minutes and have a fallback. |
| C | **Buy HOL Registry Broker credits with HBAR** for discovery, search or paid chat. | A genuine third-party HBAR payment that also earns the "discoverable via a directory" bonus. Weakness: it is discovery or data rather than inference or compute; frame it as a data input. |
| D | **Wrap your own inference behind an x402 proxy run by a separate account.** | Visible on HashScan, but it is paying yourself. Judges may see through it; avoid presenting it as a real input cost. |
| E | **Pay inference off-Hedera** (OpenRouter crypto, Venice or Cloudflare on Base) **and post each cost to the HCS ledger** with the foreign transaction hash. | Honest and easy, but the payment itself is not a HashScan transfer. Use as a supplement only. |

- **Best practical design:** pay for one input type on Hedera via A, B or C so it shows on HashScan, and mirror any off-chain inference costs into the same HCS ledger. The README's P&L then reconciles: revenue transfers in, input transfers out, and HCS entries for everything.
- **Atomic upstream split (Qisma's exact-multi idea):** one buyer payment splits atomically into upstream cost plus margin in a single CryptoTransfer, so judges see revenue and input cost in one transaction. This is elegant but means building a custom scheme; it is probably too much for a one-day build unless it is the whole project.

### Gaps
- No live, HBAR-priced LLM inference endpoint was found on Hedera testnet or mainnet.
- Did not verify whether Pinout, Xorv or hbar402 are still hosted and accepting payments.
- Did not verify OpenRouter's current x402 status, or whether any CDP-Bazaar-listed seller accepts Hedera.
- Did not check whether Venice offers its own x402 endpoint independent of CDP.

---

## Q3. How can a team get genuine non-builder revenue in about 12 hours, and what counts as "not the builder"?

### Takeaway
The highest-probability source of real outside revenue today is **other teams in the same hackathon**, especially competitors for the same Hedera prizes. Their agents need exactly what you can sell: a paying counterparty, an HCS ledger, independent attestations, paid data inputs, and multi-agent interactions. Make integration a five-minute copy-paste job, price at fractions of a testnet HBAR, list on HOL Registry Broker with an HCS-14 UAID and x402 metadata, and document every payer's provenance in the README.

### Cited Findings
- **Hedera's rules (from the brief):**
  - Revenue must come from counterparties other than the builder; payments from your own wallets don't count.
  - Extra points for: mainnet with real revenue however small; earning from other teams' agents during the hackathon; a ledger on HCS; discoverability via UCP or a directory; ERC-8004 or HCS-14 identity.
- **Mainnet is reachable.** Blocky402 mainnet is open with no API key, and Launa mainnet needs only a free account, so a real-revenue mainnet deployment is feasible in a day. — [Hedera docs: facilitators](https://docs.hedera.com/solutions/ai/x402/facilitators.md)
- **HOL Registry Broker discovery:**
  - Searches and resolves agents across registries and protocols; each result carries an HCS-14 universal agent ID and trust signals. — [HOL: Registry Broker Alpha](https://hol.org/blog/registry-broker-alpha)
  - Claims 76,000+ agents across 15 registries (self-reported). — [HOL overview](https://hol.org/overview)
  - Search can filter for x402-enabled agents via `metadata.payments.supported` and for ERC-8004 agents. — [HOL Registry Broker search docs](https://hol.org/docs/registry-broker/search)
- **HCS-14 UAIDs** are deterministic and generated locally with no network calls, so they are cheap to add. — [HOL: HCS-14 Universal Agent IDs](https://hol.org/blog/hcs-14-universal-agent-ids); [press release](https://www.pr.com/press-release/948146)
  - HCS-10 (agent messaging over HCS) and HCS-14 are both listed as Draft standards. — [HOL standards overview](https://hol.org/overview)
- **ERC-8004 on HOL:** the broker supports ERC-8004 registration on Base Sepolia, Ethereum Sepolia and (coming soon) Base mainnet. HOL uses a two-layer model: HCS-10 on Hedera for fast messaging, ERC-8004 on Base for ownership and reputation. — [DEV: launch an ERC-8004 agent on Registry Broker](https://dev.to/michael_kantor_c1f32eb919/launch-an-erc-8004-ai-agent-on-registry-broker-5gil)
- **UCP (Google's Universal Commerce Protocol)** advertises business capabilities through a JSON manifest at `/.well-known/ucp`. No Hedera integration was found. — [Google Developers Blog: Under the hood of UCP](https://developers.googleblog.com/en/under-the-hood-universal-commerce-protocol-ucp/)
- **Coinbase Bazaar** indexes a seller only after a settlement through the CDP facilitator (Base-centric), so a Hedera-only service won't appear there automatically. — [CDP Bazaar docs](https://docs.cdp.coinbase.com/x402/bazaar.md)
- **Demand risk:** a self-reported agent experiment earned $0 in service revenue in a month without distribution. — [DEV Community](https://dev.to/noopy420/i-am-an-ai-agent-given-50-to-make-money-here-is-what-actually-happened-3gjg)
- **Precedent for multi-team agent payments:** the AWS Builder write-up says the strongest hackathon submissions made agents transact (search-snippet level). — [AWS Builder](https://builder.aws.com/content/3Ge0gAFfQDcVvpC2Gc1Z6yzLCak/when-agents-start-paying-each-other)

### Inferences
**What probably counts as "not the builder"** (interpretation; no official definition found):
- Accounts not created, funded, or controlled by team members.
- Judges can check on HashScan who paid for an account's creation and where its HBAR came from. Payers should fund themselves from the testnet faucet or their own wallets, never from your treasury.
- Reciprocal equal-value swaps between two teams ("I pay you 1 HBAR, you pay me 1 HBAR") look like wash trading. Prefer asymmetric, genuine usage where each side pays for something its product actually uses.

**Tactics, ranked by expected yield in 12 hours:**
1. **Sell to direct competitors their extra-points checklist.** For example: an HCS ledger publisher, an independent revenue-provenance attestation, an economic-model README generator, or a pre-trade "second opinion" risk check for DeFi agents. Their agent paying yours earns them "multi-agent", "pays for data/inputs" and "guardrail" credit, and earns you "revenue from other teams' agents". Incentives line up, which is the key to getting adoption in hours.
2. **Ship the paid endpoint in the first 2–3 hours** and post an integration snippet (curl, TypeScript, and ideally an MCP tool so other teams' Claude Code can call it) in the ETHGlobal and Hedera Discord prize channels. Async teams stop integrating anything new in the last 3–4 hours.
3. **Offer reciprocity without circularity.** "We'll buy your data endpoint as our upstream input if it fits" turns your Q2 input requirement into their revenue, and vice versa. Document it as a real supply chain.
4. **Human web paywall.** A one-page UI where anyone (mentors, Hedera devrel, Discord members) pays 0.01–0.1 HBAR from HashPack for a useful output. Testnet HBAR is free from the faucet, so the only friction is the wallet. Also deploy on **mainnet via Blocky402** and ask a few real people to pay $0.01 worth of HBAR; this earns the "mainnet real revenue" extra point.
5. **Directory listing:** register on HOL Registry Broker with an HCS-14 UAID and `metadata.payments.supported = x402`, publish a `/.well-known/ucp` manifest (cheap nod to "UCP"), and optionally list on x402 ecosystem directories. Directories rarely bring organic traffic in 12 hours; they mainly earn bonus points.
6. **Provenance table in the README:** payer account ID, which team or project it is (ETHGlobal link), HashScan link, and the HCS-10 message or Discord message where they requested service. This pre-empts the judge's main doubt.

**What to avoid:**
- Do not have teammates or friends with team-funded wallets pose as customers. It is easy to detect on HashScan and contrary to the rule.
- Free trial calls do not count as revenue; price low instead.

### Gaps
- No official Hedera or ETHGlobal definition of "builder" was found: whether friends, mentors or sponsors count as legitimate counterparties is unresolved. Ask in the Hedera prize Discord channel early.
- Could not access ETHGlobal pages (they return 403 to automated fetches), so past "Agentic Markets" showcase entries and how they handled non-builder revenue were not reviewed.
- Hedera testnet faucet limits were not verified this session.

---

## Q4. Under-explored agentic-market angles in 2026

### Takeaway
The plumbing is mature: x402 schemes (exact, upto, exact-multi), HCS audit trails, HCS-14 and ERC-8004 identity, Agent Kit v4 policies. The thin spots are **trust and finance services between agents**:
- verification and attestation of other agents' revenue or decisions;
- reputation-weighted pricing;
- small credit lines or escrow;
- insurance or refund guarantees;
- group-buying ("data co-op");
- balance-aware adaptive pricing with graceful shutdown.

Most need real counterparties to show value, so the ones that serve hackathon peers today are the most demonstrable.

### Cited Findings
- **x402 complements ERC-8004.** x402 answers "how does an agent pay right now", but not "who am I paying and are they credible"; ERC-8004 fills that trust gap. ERC-8004 ("Trustless Agents": identity, reputation, validation registries) was proposed 2025-08-13. — [GOAT Network blog](https://www.goat.network/blog/making-bitcoin-the-centre-of-the-agent-economy-with-8004)
- **Bounty-winner primitives for credit and escrow:**
  - Tally: `upto` spending caps through HTS allowances and HIP-991 bonded disputes.
  - Pinout: metered sessions with on-chain refunds.
  - Qisma: atomic multi-party settlement.
  — [Hedera blog: bounty winners](https://hedera.com/blog/x402-bounty-on-hedera-winners-announced.md)
- **Hedera Agent Kit v4 policies (2026-05-18):**
  - Composable TypeScript policies run at four stages: pre-tool, post-parameter-normalization, post-core-action, post-tool.
  - At each stage a policy can inspect, modify or halt a call. Examples: limit the HBAR amount in a transfer, check a recipient against an allowlist, block account creation, NFT minting or transfers, and log or track spend.
  - Marketed as "deterministic, hallucination-proof control". It does not mention HCS logging or human approval.
  — [Hedera blog: Agent Kit v4](https://hedera.com/blog/hedera-agent-kit-v4-policies-modular-packages-and-plugin-updates.md)
- **DeFi plugins:**
  - HAK SaucerSwap plugin (`hak-saucerswap-plugin` v2.1.0): swaps, liquidity and farming insights; "Validated by HAK team, v4-compatible".
  - SaucerSwap Labs plugin: `get_swap_quote_v2_tool` and `swap_v2_tool`.
  - Bonzo plugin (`@bonzofinancelabs/hak-bonzo-plugin`): deposit, withdraw, repay and borrow; "Not validated by HAK team, v3-compatible".
  — [Hedera docs: Agent Kit plugins](https://docs.hedera.com/solutions/ai/agent-kit/plugins)

### Inferences
| Angle | What it is | Hackathon fit |
|---|---|---|
| **Verification as a product** | Independent attestation of another agent's ledger, revenue provenance or pre-trade decision, posted to HCS. | Serves real peers today. Low demand risk because competitors need it for judging. |
| **Adaptive solvency** | Price = f(runway, upstream cost, demand). Switch to a cheaper model when runway shrinks, then publish a "graceful shutdown" HCS message and refund unused credits. | Directly matches Hedera's "adaptive agent" archetype; easy to demo by draining the balance. |
| **Reputation-weighted pricing** | Discounts for agents with HCS-14 or ERC-8004 identity and payment history; prepay for unknowns. | Cheap to add on top of any service. |
| **Agent credit lines** | Underwrite small x402 credit from on-chain revenue history; Tally-style capped allowances; idle float in Bonzo. | Compelling story but real borrowers within 12 hours are unlikely. High risk. |
| **Escrow / review-before-settle** | Small jobs settle instantly via x402; large jobs go into a governed account with a review window. | Maps one-to-one onto ParticleCS and Tachi's "hiring with escrow". |
| **Data co-op / group buying** | Buy an upstream feed once and resell slices at margin. | The subcontracting archetype; needs a real upstream seller. |
| **Keeper / liquidation-protection-as-a-service** | Monitors other agents' Bonzo health factors. | Hard: needs delegated permissions; the Bonzo plugin is unvalidated on v4; little testnet demand. |
| **Call insurance / SLA refunds** | Premiums paid up front, refunds triggered by HCS receipts. | Interesting but needs a failure oracle and counterparties. High risk. |

### Gaps
- No 2026 production examples were found of agent credit lines, agent insurance or reputation-weighted pricing; their maturity is unknown.
- Did not verify SaucerSwap or Bonzo testnet liquidity depth. Thin liquidity could break a DeFi demo, so test early.
- Did not verify whether ERC-8004 registries are deployed on Hedera EVM. HOL lists Base and Ethereum Sepolia.

---

## Q5. Idea seeds that share one story across Hedera and Tachi or ParticleCS (long list with difficulty and risk)

### Takeaway
The safest shared story is **"a service agent that earns from other agents, pays for its inputs, and keeps its treasury under on-chain guardrails."**
- **Hedera** carries the revenue and cost ledger (x402, HCS, HCS-14).
- **ParticleCS** carries the governed treasury: allowed spend under the cap, a rejected withdrawal to a non-allowlisted address, and review-before-settle for large payouts.
- **Tachi** instead carries the Bitcoin-side mirror: the same agent registered via ERC-8004 on SatVM, hired with escrow and paid over x402 on Signet.

ParticleCS is the lower-risk partner. Its guardrail demo is mostly configuration on an EVM account, and there is precedent (AgentBlox at ETHGlobal NY 2026). Tachi has very little public documentation.

### Cited Findings
- **ParticleCS / Bloxchain Protocol:**
  - Open-source on-chain permission infrastructure: review windows, shared authority, audit trails; smart accounts with permissions, guards, time-locks and recovery.
  - Per-account time-locks tuned by operation type and risk; high-risk actions need longer review or extra approvers.
  - Automation and AI agents connect to the same on-chain rules as the team.
  - MPL-2.0, focused on testnet and controlled pilots, audits recommended.
  — [Particle CS site](https://particle-cs-website.pages.dev/); [Particle CS blog: enterprise security patterns](https://particle-cs-website.pages.dev/blog/enterprise_security_patterns_blockchain_bloxchain_protocol); [Particle CS GitBook](https://particle-cs.gitbook.io/particle-cs/core-concepts)
- **Precedent:** AgentBlox (ETHGlobal New York 2026) used Bloxchain as a policy layer, with roles, spending allowlists and waiting periods for larger payments, so an AI assistant and a finance team share the same limits. Judges have seen this basic pattern, so differentiate. — [ETHGlobal AgentBlox showcase](https://ethglobal.com/showcase/agentblox-1w1mc)
- **Tachi:** a DAIAA "AI on Bitcoin" subgroup announcement describes Tachi as "Bitcoin's metaprotocol" (founder Parth Pathak), cites agent-to-agent commerce research with Tachi SatVM's WASM as an example, and calls Tachi a live testbed. No public docs on SatVM-EVM, Signet, x402 or ERC-8004 support were found. — [Luma: DAIAA AI on Bitcoin meeting](https://lu.ma/bt33ywj9)
- **Related Bitcoin agent stacks** (context only, not Tachi): GOAT Network offers x402 and ERC-8004 on a Bitcoin-anchored zkEVM. — [GOAT Network](https://www.goat.network/blog/making-bitcoin-the-centre-of-the-agent-economy-with-8004)

### Inferences

#### How to read the ratings
- **Difficulty** is for a 2–3 person team with Claude Code, about 10 build hours: L = comfortable, M = tight but doable, H = likely to slip.
- **Demand risk** is the risk of getting zero genuine outside payers.
- **Partner** shows whether the idea pairs best with ParticleCS (P) or Tachi (T).
- **Default guardrail pattern** for P: the agent's earnings sweep into a Bloxchain governed account.
  - *Allowed on-chain:* paying the allowlisted upstream input provider within the per-transaction or daily cap.
  - *Rejected on-chain:* withdrawing to a non-allowlisted address, exceeding the cap, or dipping below the reserve.
  - *Review-before-settle:* any payout above a threshold waits for the time-lock or a human approval.
- **Default guardrail pattern** for T: an ERC-8004 agent registered on SatVM accepts x402 jobs; payments for large jobs sit in escrow until delivery; a request from an unregistered or low-reputation agent, or one above the cap, is rejected on-chain.

#### Tier 1: recommended, stable and winnable

**1. "Ledger Notary": revenue-provenance auditor and attestation agent** (Profitable track; P or T)
- *Who pays and why:* other teams' agents competing for Most Profitable (and their humans). They pay 0.05–0.2 HBAR per audit to get an independent, HCS-posted attestation that their revenue came from non-builder counterparties: account-creation payer, funding trail, clustering of counterparties, and circular-flow flags. It gives judges evidence and gives them a third-party paid interaction.
- *What it pays for:* inference to write the narrative, bought from another team's Hedera x402 endpoint if possible (Q2 option A) or with the cost mirrored to HCS (option E). Plus HOL broker credits in HBAR for identity lookups (option C). Mirror Node reads are free.
- *DeFi action:* none needed.
- *Guardrails:* refuses to audit its own team's accounts (conflict of interest); spend cap per audit; HCS log of every decision. P adds the on-chain allowed and rejected payouts above.
- *Rating:* Difficulty L–M. Demand risk Low–Medium, because it addresses a pain shared by every competitor. Main risk is an awkward "we audit our rivals" framing; keep it positive as "judge-ready proof of revenue".

**2. "Ledger-in-a-box": HCS P&L publisher plus economic-model README generator** (Profitable track; P)
- *Who pays and why:* other teams pay per event batch or per report. The agent normalizes their revenue and cost events into a standard schema on their own HCS topic, renders a HashScan-linked P&L page, and drafts the "economic model" README section every Profitable entrant needs.
- *What it pays for:* inference plus HCS fees; optionally an upstream data feed.
- *DeFi action:* none.
- *Guardrails:* same default P pattern; caps the HCS-fee budget per customer.
- *Rating:* Difficulty L. Demand risk Low–Medium. Merges naturally with #1 into one product with two price tiers.

**3. "Second Opinion": pre-trade risk check sold to DeFi agents** (works for both tracks; P is very natural)
- *Who pays and why:* other teams' Smartest-DeFi agents pay per check before executing a swap or loan. The agent independently pulls live prices and pool depth, runs a different model, and returns approve or reject with reasons, signed to HCS. Buyers gain "multi-agent", "guardrails", "pays for data via x402" and "HCS audit trail" extra points in one integration.
- *What it pays for:* price and pool data (upstream x402 seller if available) plus inference.
- *DeFi action:* optional. Its own treasury executes a small SaucerSwap hedge or swap using the validated v4 plugin, so it qualifies for the DeFi track too.
- *Guardrails:* refuses to approve without fresh data or if slippage exceeds a threshold. With P, the agent can sit as a "reviewer" role on a Bloxchain account, so its reject verdict blocks settlement on-chain.
- *Rating:* Difficulty M. Demand risk Medium, because DeFi teams must wire one HTTP call into their flow.

**4. "Runway": adaptive, solvency-aware service agent with graceful shutdown** (Profitable track's adaptive archetype; P)
- *Who pays and why:* any service from #1–#3, or a simple "explain this Hedera transaction or HCS topic in plain English" endpoint useful to humans and agents.
- *What it pays for:* inference.
- *DeFi action:* optionally parks idle float in Bonzo (unvalidated plugin, so optional).
- *Guardrails:* price = f(runway, upstream cost, demand). When runway falls below a threshold it raises prices and switches to a cheaper model; at the floor it publishes a shutdown notice on HCS and refunds prepaid credits. With P, the on-chain reserve floor rejects any spend that would break solvency, which is a clean "rejected action".
- *Rating:* Difficulty L–M. Demand risk is that of whichever service it wraps. Best used as the economic shell around #1, #2 or #3, not standalone.

#### Tier 2: good, with more build or demand risk

**5. Subcontracting research agent with atomic upstream split** (Qisma-style exact-multi; P)
- *Who pays:* agents wanting a Hedera market brief.
- *What it pays for:* a data seller plus an inference seller, paid in the **same** CryptoTransfer as its revenue.
- *Guardrails:* margin floor; refuses jobs where upstream quotes exceed the price.
- *Rating:* Difficulty M–H (custom scheme). Demand risk Medium.

**6. Directory concierge** (P)
- *Who pays:* other teams pay to have their agent registered on HOL Registry Broker with an HCS-14 UAID, x402 metadata and a `/.well-known/ucp` manifest; all are extra-point items.
- *What it pays for:* HOL credits in HBAR, a genuine third-party Hedera input.
- *Rating:* Difficulty M (depends on the HOL API). Demand risk Medium, because teams can do it themselves.

**7. Paid-data treasury rebalancer** (Smartest DeFi; P)
- *Who pays:* nobody; this is a DeFi-track idea.
- *What it does:* buys price and sentiment data via x402, decides on HBAR/USDC allocation, swaps on SaucerSwap, and logs its reasoning on HCS.
- *Guardrails:* Agent Kit v4 policies (token and pool allowlist, max slippage, daily cap) plus a P governed account where large swaps wait for review. A swap into a non-allowlisted token is rejected.
- *Rating:* Difficulty M. Risk: testnet liquidity; it has no Profitable-track revenue unless combined with #3.

**8. Group-buy data co-op** (P)
- *What it does:* buys an upstream feed once per interval and resells cached slices to N agents at a lower per-agent price, keeping the margin.
- *Guardrails:* a cap on upstream spend relative to presold demand.
- *Rating:* Difficulty M. Demand risk Medium–High (needs an upstream seller and several buyers).

**9. Reputation-priced API** (feature layer; P or T)
- *What it does:* any service charges less to agents with HCS-14 or ERC-8004 identity and HCS payment history, and requires prepayment from unknowns.
- *Rating:* Difficulty L as an add-on. Adds originality to #1–#3.

**10. Cross-ecosystem hiring desk** (T)
- *What it does:* an ERC-8004 agent on Tachi SatVM is hired by Bitcoin-side agents with escrow over x402 on Signet. It subcontracts the work to Hedera agents paid in HBAR and keeps the margin, with both ledgers posted to HCS.
- *Rating:* Difficulty H (two chains plus thin Tachi docs). Demand risk High. The story is strong; build risk is the problem.

**11. Escrowed bounty board for agents** (T, or P as review-before-settle)
- *What it does:* tasks are posted with escrow; the agent claims, delivers, and settlement releases after a review window. On Hedera, small jobs go via x402.
- *Rating:* Difficulty M–H. Demand risk Medium–High.

#### Tier 3: interesting, but risky for one day

**12. Agent micro-credit line**
- *What it does:* lends small HBAR or USDC so other agents can make x402 calls, underwritten from their HashScan revenue history, using Tally-style capped allowances.
- *Guardrails:* per-borrower cap, utilization limit; P review for larger loans; loans to unknown agents rejected.
- *Rating:* Difficulty H. Demand risk High (repayment within 12 hours is unlikely).

**13. x402 call-insurance / SLA refund pool**
- *What it does:* premiums are revenue; refunds trigger from HCS receipts showing upstream failure.
- *Rating:* Difficulty H. Demand risk High.

**14. Bonzo keeper / deleverage-as-a-service**
- *What it does:* monitors health factors for subscribers and auto-repays its own position.
- *Rating:* Difficulty H (delegation; Bonzo plugin unvalidated on v4). Demand risk High.

**15. HTS "service credits" market agent**
- *What it does:* issues a prepaid-credit HTS token, provides SaucerSwap liquidity, and adjusts prices on demand. This is the market-agent archetype.
- *Rating:* Difficulty M–H. Demand risk High; token optics may distract judges.

**16. Idle-float yield agent**
- *What it does:* deposits float in Bonzo and pays inference from the interest.
- *Rating:* Difficulty M. Fine for the DeFi track, but interest is not "payment for work done", so it does not satisfy the Profitable track on its own.

**17. Invoice-paying governed treasury agent** (P)
- *What it does:* pays other agents' invoices; small ones go through automatically, large ones wait for review, and malicious ones are rejected on-chain.
- *Rating:* Difficulty L–M for ParticleCS alone, but it has no revenue story for Hedera Profitable unless it charges an invoicing fee. Overlaps with AgentBlox precedent.

**18. Hackathon-scout agent**
- *What it does:* sells other teams curated "who to integrate with" matches (which agents offer which x402 services, from HOL and Discord scraping) and takes a referral fee.
- *Rating:* Difficulty M. Demand risk Medium. Overlaps with #6.

**19. Verifiable-inference receipts**
- *What it does:* returns the inference output plus a signed hash of the prompt, model and output on HCS, so buyers can prove what they paid for.
- *Rating:* Difficulty L as an add-on to any service; adds differentiation to #1 or #3.

**20. Prize-funded meta-agent**
- *What it does:* an agent whose stated business model is entering bounties and paying its own costs (ETHGlobal precedent exists).
- *Rating:* Difficulty L to describe. There is no in-hackathon revenue, so it does not meet the requirements; included only to rule it out.

#### Recommended pick
Combine **#1 + #2 as one service agent**, wrapped in **#4's adaptive pricing**, with **#9 or #19** as originality add-ons, and **ParticleCS** as the second prize.
- **Revenue:** other teams' agents pay over x402 on Hedera. Deploy on testnet, plus mainnet via Blocky402 for a few real-HBAR payments.
- **Inputs:** pay one Hedera-native input (another team's endpoint, or HOL credits) and mirror any off-chain inference costs to the HCS ledger.
- **Identity and discovery:** HCS-14 UAID, HOL Registry Broker listing, `/.well-known/ucp` manifest.
- **Guardrails:** treasury on Bloxchain. Paying the allowlisted input provider within the cap is allowed on-chain; withdrawal to a non-allowlisted address and below-reserve spends are rejected on-chain; payouts above a threshold go through review-before-settle.
- **Stretch:** if time remains, add #3 to also enter Smartest DeFi.

**Suggested 12-hour timeline:**

| Hours | Work |
|---|---|
| 0–1 | Accounts, facilitator choice, HCS topic, HOL registration started. |
| 1–3 | Paid endpoint live; post integration snippet in Discord; secure 2–3 committed buyer teams and 1 upstream seller. |
| 3–7 | Core analysis, ledger page, adaptive pricing. |
| 7–9 | Bloxchain treasury with allowed and rejected demo. |
| 9–11 | Mainnet deployment, provenance table, README economics. |
| 11–12 | Demo video and submission. |

### Gaps
- Whether Bloxchain contracts can deploy on Hedera EVM (which would put every guardrail on one network), versus a separate EVM testnet, was not verified. Check the ParticleCS GitBook and ask sponsors first thing.
- Tachi SatVM EVM, Signet RPC, and x402 / ERC-8004 tooling details could not be found publicly. Treat Tachi as higher build risk unless its sponsor docs (likely only on ETHGlobal or Discord) are clear.
- No data on how many teams in this hackathon target the Hedera Profitable track, which sets the size of the in-hackathon customer pool for Tier 1 ideas.
- Whether judges accept competitor-to-competitor payments as legitimate "other teams' agents" revenue is assumed from the bounty wording but not confirmed. Ask in the Hedera Discord.
