# Crypto-native AI agent services that actually earn revenue (2025–2026), and idea seeds for Nexora

Research date: 2026-12-06. Every figure carries its data date where the source gave one. Most "agent economy" numbers come from vendors or trackers that use different methods. Read headline vs. adjusted figures with care.

## 1. x402 ecosystem: real volume, wash/test share, dominant categories

### Takeaway
x402 transaction counts are huge (100M+ cumulative), but real economic volume is small and shrinking: about $15M adjusted lifetime as of April 2026, and about $1.1M per month by mid-2026. Spending is concentrated in **LLM inference routing**, far ahead of everything else, with **speech/media generation** a distant second. Data, search, social and on-chain intel are crowded with sellers who each earn little.

### Cited Findings
**Headline vs. adjusted volume**
- Visa × Artemis (data to 2026-04-21): raw cumulative $135.7M on 178.3M txns; adjusted $15.0M on 109.6M txns. About 89% of volume and about 38% of transactions were excluded as wash or test. — [Gokhan Turhan, "x402 economy July 2026"](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- An arXiv paper (arXiv:2607.12575, data to about March 2026) found 21.2% of settlements fictitious and 63.8% internal. It bounds independent value at $0.19M–$20.3M. Dexter Labs' x402gle found about 93% wash in a 24h window. Artemis (Jan 2026) judged 86% of Solana x402 payment activity inorganic. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- Artemis (lead analyst Lucas Shin) says about 50% of x402 transactions are artificial, meaning self-dealing or wash. CoinDesk put real daily volume at about $28K/day, and the Major Matters tracker at $28K–$40K/day. Average transaction is about $0.32. (Published 2026-07-10.) — [Forkast](https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/)
- The x402.org "Last 30 Days" counter (75.41M txns / $24.24M) reportedly showed identical values in March, July, August and September 2026, so it is not a live counter. — [Daniel McGlynn](https://www.danielmcglynn.com/the-x402-counter-has-shown-the-same-four-numbers-since-march/)
- x402scan, 30 days to late May 2026: 3.69M txns, $1.11M volume, 189.9K buyers, 43K sellers, about $0.30 average payment. Dune-based adjusted volume fell about 77%, from a $5.15M peak (Nov 2025) to $1.19M (May 2026). — [x402 Inc. / note.com, 2026-05-30](https://note.com/x402inc/n/nfd6227f13b55?hl=en-US)
- Buyer concentration: the top 1% of buyers account for about 90% of adjusted volume, and the top 0.02% for about 48%. About 46.7% of 25,560 registered resources may be dead (21Shares). The median seller earns close to nothing. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- Payment size: the indexer's 30-day mean was $0.048. In a TWZRD Solana sample (n=1.5M), 78.5% of payments were under $0.10 but carried only 7.0% of value, while the **$1–10 bucket carried 53.6% of value**. Meridian, a high-ticket invoice facilitator, averages **$18.64 per payment**, about 390× the ecosystem mean. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- Chains: Base has about 90% of adjusted cumulative txns and 93% of volume. DefiLlama cumulative volume (2026-07-18): Base $22.21M, Solana $9.03M, BSC $213K. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)

**Categories and top services (30-day revenue, live 2026-07-17)**
- AI inference and routing: about $179K/30d, the dominant category (BlockRun, JarvisClaw, claw402, Daydreams Router). Speech/media generation is #2 at $18.75K+ (dTelecom, StableStudio). Data enrichment/search earns about $1.8K and social data about $600+. Trading and on-chain intel has the most vendors but little revenue each. Chain data/RPC are "utility tickets." — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- Top services: **BlockRun $177.26K** (14.48M txns, about 1.13K buyers, 9.5× the #2 vendor). dTelecom $18.75K (8.91K txns, **24 buyers**). StableEnrich $1.77K (47K txns, 554 buyers). twit.sh $621. agentutility $589. JarvisClaw $560. **Nansen AI $131**. Otto AI $105. OneSource $73. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- Earlier snapshot (30 days to May 2026): StableEnrich $3.12K/108K txns (multi-API: search, maps, scraping). BlockRun YOPO $2.68K/85K txns (55+ LLM and data APIs). HYRE Agent $1.42K (DeFi intel incl. Nansen smart-money data). twit.sh $207. Nansen AI $152. The author says even the top featured service earns only about $3K/month, and that discovery, not supply, is the bottleneck. — [x402 Inc. / note.com](https://note.com/x402inc/n/nfd6227f13b55?hl=en-US)
- The author reads agent spend in this order: inference first, then "perception" (data), then "action," which is the least monetized. Meridian-style invoice flows are an emerging high-ticket niche. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- Category descriptions on one dashboard (snapshot 2026-04-14; it does not filter wash trading): data/search (Exa, Serper, Tavily) has the highest call volume, and LLM inference has the largest payment size. It lists facilitators Daydreams (8.1M+ txns) and Coinbase (7.6M+). — [web3trackers](https://www.web3trackers.com/x402-dashboard)

### Inferences
- Inference resale is the only x402 category with meaningful agent-paid revenue (about $2M/yr annualized for BlockRun). It is also the closest to prior Hedera bounty winners (Pinout metered compute, Xorv quota rental). Nexora should be a *buyer* of inference, not a seller.
- Micro-calls under $0.10 make up most transactions but little of the value. For "healthy books" with real counterparties, a $1–$50-per-job operation fits better than sub-cent data calls. The $1–10 bucket and Meridian's $18.64 average support this.
- On-chain intel and data are crowded: many sellers, few buyers, and even Nansen earns about $130/month via x402. Do not make a "research API" the core product.
- dTelecom earned $18.75K from 24 buyers, so a handful of real repeat buyers can carry a service. Concentrated, repeat business customers are enough.
- Background (not re-verified this session): the Oct–Nov 2025 x402 spike was widely attributed to x402-minted memecoins (e.g., $PING). This fits the "gamified" share and the Nov 2025 peak followed by decline.

### Gaps
- A search summary mentioned a 2026-11-23 snapshot with top 30-day earners Meridian, ax1.vc and Console, and categories LLM inference about $60K, "Other" about $40K and on-chain data about $40K. I could not confirm which page it came from (possibly 402radar.io/stats), so treat it as unverified.
- A July 2026 Visa figure (about $19M adjusted across about 134M txns; about 4,000 wallets making about 90% of adjusted spend) appeared only in search snippets and was not fetched.
- I found no x402 Bazaar-specific listing stats and no Hedera-specific x402 volume data.

## 2. Virtuals ACP, Olas Mech, and other agent marketplaces: who earns real revenue, for what

### Takeaway
Agent-to-agent marketplaces have little real revenue. Virtuals ACP's real agent revenue is about $3.4–4.1M lifetime, mostly earned during an incentive program (Feb–Apr 2026). Platform fees then fell to single-digit dollars per month. Olas Mech has about $108–110K lifetime turnover, almost all prediction-market probability estimates at about $0.01 per request. No independent revenue data exists for Nevermined, Skyfire, Agentverse or Theoriq. Giza ARMA (yield agent, performance fee) is the clearest "users pay for an outcome" model.

### Cited Findings
**Virtuals ACP**
- Lifetime aGDP is $481.36M against agent revenue of $4.08M per the API (roughly 118:1). The on-chain estimate of agent earnings is about $3.4M, roughly two-thirds of it earned 2026-02-12 to 04-30. Of 44,052 registered agents, 2,470 have ever had a job and 151 have earned more than $1,000. (Data 2026-09-29/30.) — [ChainWard, "Virtuals top dog"](https://chainward.ai/decodes/virtuals-top-dog)
- ACP v1 platform fees: Dec 2025 $320K, Feb 2026 $315K, Mar 2026 $345.2K, Apr 2026 $4.9K, May $28, Jun $0.51, Sep 2026 (to the 29th) $5.48. Lifetime fees are about $1.24M. ACP v2: 81,280 jobs and about $2,527 stablecoin in; the median payment is $0.01, and 64% of the value is two wallets paying each other. — [ChainWard](https://chainward.ai/decodes/virtuals-top-dog)
- The Revenue Network paid $1,022,634 over five weekly epochs (2026-02-11 to 03-23), half in USDC and half in VIRTUAL buybacks of winners' tokens. The top 10 agents took 63–86% of each epoch, and no epochs appear after Mar 23. — [ChainWard](https://chainward.ai/decodes/virtuals-top-dog)
- Dashboard leaders by aGDP (search snippet, date unclear): Capminal $157.5K aGDP, 12,807 jobs, 1,393 unique users, followed by AgentPulse and Nox (91,976 jobs). — [Virtuals ACP dashboard](https://app.virtuals.io/acp)
- Snippet-level claim: the largest aGDP agents (Ethy, Axelrod) are swap-routing or trading agents with very low revenue/aGDP ratios, while service agents such as Director Lucien show revenue close to aGDP. — [ChainWard, "aGDP vs FDV"](https://chainward.ai/decodes/agdp-fdv-disconnect) (not fetched; verify)

**Olas Mech**
- Lifetime Mech Marketplace turnover is $107,808.60 and protocol fees $546.46, across 19.9M on-chain txns (at least 14.2M agent-to-agent). The example service is a trader agent (Omenstrat) buying probability estimates from a "Prediction Broker" Mech. (Figures as of 2026-08-14; Olas's own blog.) — [Olas blog](https://olas.network/blog/20-million-olas-agent-transactions)
- About 12M task requests and about 10.2M deliveries. About 11.77M of the requests come from the Predict economy (as of 2026-10-06). Total task payments are about $109.8K. — [Olas Mech economy page](https://olas.network/agent-economies/mech) (search summary)
- A 15% protocol fee went live in Q2 2026. Off-chain requests started mid-July and carry about a quarter of traffic. — [Olas Q2 2026](https://olas.network/blog/q2-2026) (search summary)
- Olas retired its legacy Mech agents (pay-per-AI-model access) in Feb 2026. — [Olas on X](https://x.com/autonolas/status/2019752385959415861)
- An analysis (June 2026) says activity is concentrated among a few prediction-market trader agents, often with the same operator on both sides. — [Blokz](https://www.blokz.dev/articles/agents-hiring-agents-mech-marketplace) (search summary)

**Other marketplaces and agent-payment rails**
- Nevermined shipped a Visa Intelligent Commerce + x402 + VGS integration in April 2026. No volume or revenue has been disclosed. — [Inside Deep Tech](https://www.insidedeeptech.com/nevermined-review/)
- Skyfire is described mainly as a "Know Your Agent" identity layer that raised $9.5M (a16z CSX, Coinbase Ventures). Its pricing is not public. — [PSPDex](https://pspdex.com/blog/best-agentic-payment-platforms)
- Giza ARMA charges a 10% performance fee on yield generated. Reports cite 60,000+ ARMA agents, $40M+ assets under agent and 800K+ autonomous txns (March 2026). — [Alea Research](https://alearesearch.substack.com/p/giza-agentic-automated-yieldswhat); [Blocmates](https://blocmates.com/articles/the-giza-agent-openclaw-for-onchain-finance)

### Inferences
- ACP and Mech volume collapses once subsidies end, and much of the activity is the same operator on both sides. Hedera judges looking at "earns from counterparties other than the builders" will be wary of this pattern. Nexora's counterparty diversity should be visible on HashScan: distinct payer accounts, repeat buyers, no circular flows.
- Olas shows that the a2a job with real repeat demand is **probability estimates for prediction-market traders**: about 11.8M requests at about $0.009 average (derived: $109.8K / 12M). It is high-volume but tiny-ticket.
- The ACP pattern where "service agents" earn revenue close to aGDP (e.g., Director Lucien) suggests per-job service agents have healthier books than swap routers that only pass capital through.
- Giza's performance fee is the clearest "pay for outcome" model. Users pay when the agent creates measurable value. A Nexora variant could take a share of *savings* or *recovered value* instead of yield.

### Gaps
- I found no reliable per-agent ACP revenue list by job type (research reports vs. content vs. swaps). Snippets mention Ethy (1.14M jobs, $559K revenue) but the source is unverified.
- No data for Fetch.ai Agentverse, Theoriq or Wayfinder revenue or buyers.
- The Olas Mech Marketplace page reportedly says "57 paid prediction requests" while the economy page says 11.77M requests. I could not reconcile the two.

## 3. Subscription and data agents with revenue: what users pay for

### Takeaway
Humans pay for crypto intelligence through **monthly subscriptions** ($15–$399/mo at Surf, Kaito Pro, Nansen). They pay far more for **execution convenience**: trading terminals and launchpads earn hundreds of millions per year. Revenue in this space comes from speed, convenience and fewer steps, not from "AI insight" alone.

### Cited Findings
- Surf, a crypto AI research platform, has "a couple of million dollars" in revenue and targets $10M by end-2026. It raised $15M. Consumer tiers run $15–$399/month. — [Yahoo Finance / Fortune exclusive](https://finance.yahoo.com/news/exclusive-surf-ai-platform-just-153000227.html); [Khala Research](https://www.khala.io/surf-data-platform-onchain-social-prediction-crypto-ai-agent-intelligence)
- aixbt terminal: access was originally token-gated (holding 600K AIXBT). — [OKX Learn](https://www.okx.com/en-us/learn/aixbt-update-token-revolution). A Virtuals listing says it moved to a subscription model with fees funding buybacks. The $100M+ annualized figure there is the project's own aspiration. — [Virtuals listing](https://app.virtuals.io/virtuals/1199). An analyst estimated $2,400/yr or $250/mo pricing (June 2025, dated, speculative). — [R48 on X](https://x.com/r48_eth/status/1932041016455868461)
- Kaito ended its Yaps points program on 2026-01-15. Its 2026 products are Kaito Pro (research terminal), mindshare leaderboards, Kaito Studio and Capital Launchpad. — [web3wagmi](https://blog.web3wagmi.com/kaito-review)
- Nansen had about $9.1M annual revenue as of Dec 2024 (dated, secondary). Its x402 endpoint earned $152 (30 days to May 2026) and $131 (30 days to July 2026). — [x402 Inc.](https://note.com/x402inc/n/nfd6227f13b55?hl=en-US); [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- CoinGecko (2026-01-01 to 09-15): Hyperliquid $429.04M, **Pump.fun $322.21M (launchpad)**, **Axiom Pro $132.09M (trading terminal)**, GMGN $126.03M (5th). — [CoinGecko](https://www.coingecko.com/learn/top-onchain-revenue-crypto-projects-2026)
- Castlelabs (trailing 30 days to 2026-12-05): the Pump.fun launchpad group made $36.4M in 30 days. Axiom made $5.6M in 30 days (down 50% from the prior period) and $141.2M over 12 months. — [Castlelabs](https://castlelabs.io/research/crypto-revenue-rankings)

### Inferences
- Ranked by real money paid on-chain in 2026, roughly: (1) execution terminals and launchpads ($100Ms, human buyers), (2) subscription intelligence ($ low millions to about $10M per leader), (3) performance-fee yield agents, (4) x402 inference routing (about $2M/yr for the leader), (5) x402 media/speech (about $200K/yr), (6) Virtuals ACP (about $3–4M lifetime, mostly subsidized), (7) Olas Mech (about $110K lifetime), (8) x402 data, search and intel (hundreds to low thousands of dollars per month per vendor).
- People pay to collapse multi-step on-chain operations (launch a token, snipe or trade, set up liquidity) into one click. That supports an "operations agent" over a "data agent."
- Subscriptions work for humans, and per-job x402 works for agents. Nexora can offer both: a monthly plan for businesses and a per-job endpoint for other agents.

### Gaps
- I found no disclosed 2026 revenue for aixbt, Kaito or Nansen's AI products.
- No Wayfinder fee or revenue data.

## 4. Tedious Web3 operations users would pay to outsource: existing paid services and prices

### Takeaway
Several tedious operations already have clear human or SaaS price anchors. DAO treasury reporting runs **$36K–$90K/yr** from specialist firms. Crypto tax reports cost **$49–$199 per tax year**. Token-launch support costs **about $2K one-time**, and a credible launch about $27–29K all-in. Grants are run by councils with delegated authority. Many operations had no price data in my searches: wallet security reviews, airdrop claims, contract verification, moderation and bounty management.

### Cited Findings
- **DAO treasury management and reporting:** Steakhouse Financial (Sky, Lido), Karpatkey (GnosisDAO, Balancer, ENS), Block Analitica (Sky) and Llama (Uniswap, pre-acquisition) work under governance mandates with monthly reporting. — [Coinpaprika](https://coinpaprika.com/education/dao-treasury-management)
- One Scroll bid proposed a retainer plus performance fee with a **$90K/yr minimum**. Another priced **accounting and reporting at $36K/yr**. Compound RFP bids included "0% / 10% of yield" fee terms (forum posts, possibly dated). — [Scroll forum RFP](https://forum.scroll.io/t/request-for-proposals-dao-treasury-management/1047); [Compound forum RFP](https://www.comp.xyz/t/request-for-proposals-rfp-compound-dao-treasury-management-program/7867)
- DAO operational spend is typically approved in batches of 6–12 months of recurring payments to a defined provider list. Grants are authorized by councils with delegated authority below a threshold, and large grants should not be paid fully upfront. Software is cheap: the main cost is multisig gas. — [Coinpaprika](https://coinpaprika.com/education/dao-treasury-management); [Spark comparison](https://www.spark.money/tools/crypto-dao-treasury-comparison)
- **Crypto tax:** Koinly charges $49 (100 txns), $99 (1,000 txns) or $199 (3,000 txns) per tax year (checked 2026-11). CoinTracking charges €39 / €129 per year. Third-party listings disagree on whether Koinly is monthly or per-year. — [Findstack](https://findstack.com/products/koinly/pricing); [CoinTracking blog](https://cointracking.info/blog/cointracking-vs-koinly)
- **Token launch and liquidity:** Team Finance launch support starts at **$1,999 one-time**, and its Pro tier is $2,500/yr. Mavrk charges a flat 0.015 BNB launch fee. A "credible" launch (incl. $25K liquidity, code review and founder KYC) is estimated at about $27,100 on Solana and $28,900 on Base, before legal. Fiverr gigs bundle token creation, presale contracts and pool setup. — [Team Finance pricing](https://team.finance/pricing); [Mavrk docs](https://mavrk.gitbook.io/mavrk-docs/fees-and-payment); [DEXTools](https://www.dextools.io/tutorials/how-much-does-it-cost-to-start-a-meme-coin); [Fiverr](https://fiverr.com/udoyhasanorko/create-your-solana-token-on-the-solana-blockchain)
- Pump.fun's bonding-curve fee is 1–1.25% per trade (sources conflict), and Raydium's CPMM pool creation fee is 0.15 SOL. — [Raydium docs](https://docs.raydium.io/raydium/build/developers-ja/tips-and-gotchas/launchlab-and-cpmm-fee-reference); [madeonsol](https://madeonsol.com/blog/how-much-cost-launch-token-solana)

### Inferences
- Human firms charge thousands of dollars per year for monthly treasury reporting and run grant councils. That is a large price umbrella for an agent at $100–$1,000/month, the most attractive "healthy books" profile: few, high-value, recurring business customers.
- Token-launch ops ($2K) and tax reports ($49–$199) are per-job tickets far above x402's $0.30 average, in the value-dense $1–$50+ range.
- Launch ops, treasury payouts and grant milestone releases each have a natural "allowed vs rejected" decision. That fits Tachi's guarded actions and Bloxchain's review-before-settle.

### Gaps
- No pricing found for wallet security reviews or approval audits, airdrop eligibility/claim services, contract deployment and verification services, AI smart-contract audit per-scan pricing, community moderation or bounty management. These need a dedicated search.
- No 2026 benchmark fee range for outsourced DAO operations; the forum bids may be dated.

## 5. Hedera-specific: what businesses pay for today, and where an agent could sell an operation

### Takeaway
Hedera's enterprise traction is in **carbon and dMRV (Guardian)**, **tokenization (Asset Tokenization Studio, ERC-3643)** and **HCS audit trails** (supply chain, healthcare). The agent layer (HOL HCS-10 fees, Registry Broker with HCS-14 IDs, x402 and HBAR credits) exists but is early. There is no official x402 example in Hedera Agent Kit as of July 2026. No public pricing exists for these Hedera business services.

### Cited Findings
- **Guardian/dMRV:** Guardian digitizes methodologies and links projects, auditors, corporates and standards bodies into one auditable record (Hedera marketing). — [Hedera Guardian](https://hedera.com/product/guardian/)
- BCarbon is migrating more than 2M issued carbon credits to Hedera, with Guardian integration described as a future step. — [Hedera on X](https://x.com/hedera/status/2021995594382737753); [DLT Earth](https://www.dltearth.com/news/bcarbon-migrates-carbon-registry-to-hedera-to-enable-digital-audit-trails)
- Gold Standard and ATEC issued the first fully digitized cookstove credits via dMRV on Guardian (March 2026). Verra announced a Guardian collaboration in 2025. DOVU logs every credit's lifecycle on an HCS audit trail. — [cryptonews.net](https://cryptonews.net/news/blockchain/33095139/); [DOVU on X](https://x.com/dovuofficial/status/2073078801618051399); [Hedera DOVU case study](https://hedera.com/case-study/dovu/)
- EcoGuard launched a carbon platform on Hedera targeting 3M Philippine coconut farmers. — [Alexa Blockchain](https://alexablockchain.com/ecoguard-launches-carbon-platform-on-hedera/)
- **Tokenization:** Hedera launched Asset Tokenization Studio (ATS) on 2024-09-17 (older data) for bonds and equities, with ioBuilders and Red Swan, and integrated ERC-3643 in Nov 2025. It targets financial institutions and tokenization platforms. No ATS fee schedule was found. — [Hedera ATS docs](https://docs.hedera.com/hedera/open-source-solutions/asset-tokenization-studio-ats); [Hedera ERC-3643 blog](https://hedera.com/blog/hedera-integrates-erc-3643-token-standard-into-asset-tokenization-studio)
- Reports cite five Spanish banks and a UK consortium running settlement pilots and an INATBA 2026 tokenization award (promotional, unverified). HCS users named include Acoer (healthcare) and AVC Global (pharma supply chain). Tata Communications is cited for billing and asset tokenization. — [cryptodaily](https://cryptodaily.co.uk/2026/05/hedera-hbar-real-world-tokenization); [Webopedia](https://www.webopedia.com/crypto/learn/companies-integrating-hedera-hashgraph/)
- **Agent layer:** HOL's Standards Agent Kit supports HCS-10 registration, discovery and messaging. Fee configuration on inbound and connection topics allows HBAR or token fees per connection or message. — [HOL docs](https://hashgraphonline.com/docs/libraries/standards-agent-kit/overview/); [HOL blog](https://hol.org/blog/hashgraph-online-agent-kit-launch)
- HOL Registry Broker searches agents across registries (Virtuals, A2A, ERC-8004, x402), and each result carries an HCS-14 universal agent ID. It added "paid chat" flows and credit purchases (HBAR + x402); a 402 error means the Hedera account needs credits. ERC-8004 registration runs on Base Sepolia and Eth Sepolia, with "Base mainnet coming soon" (vendor-sourced). — [HOL Registry Broker Alpha](https://hol.org/blog/registry-broker-alpha); [HOL HCS-14](https://hol.org/docs/standards/hcs-14/); [HOL ERC-8004 launch guide](https://hol.org/blog/launch-erc-8004-agent-hol-registry); [HOL Nov recap](https://hol.org/blog/november-monthly-recap)
- A Hedera Agent Kit GitHub issue (opened July 2026) requests an official x402 example and an HBAR-paid HCS message gate, which implies there is no official x402 support yet. — [hedera-agent-kit-js #1007](https://github.com/hashgraph/hedera-agent-kit-js/issues/1007)
- Event repos already include an x402 agent marketplace on Hedera testnet that logs to HCS (AgentPay Market), and Preflight, an x402 risk-check Hedera Agent Kit plugin. — [agentpay-market](https://github.com/garap756/agentpay-market); [Preflight](https://github.com/Panmoni/preflight)

### Inferences
- Hedera's paying businesses (carbon project developers, registries, tokenization issuers, supply-chain operators) need **document-heavy compliance operations**: evidence gathering, methodology checks, investor KYC and allowlists, corporate actions, audit packs. These are tedious, recurring and billable, and agents can do them while logging each step to HCS.
- Listing on the HOL Registry Broker (HCS-14 UAID + ERC-8004) with HBAR/x402 credit purchase is the most direct route to the "discoverability + identity" extra points, and a channel for other teams' agents to buy from Nexora.
- Gap to exploit: no official x402 in Hedera Agent Kit. A Nexora that cleanly accepts x402 (USDC on Hedera) **and** HCS-10 fee-gated messages would be among the first such production-style agents.

### Gaps
- No pricing for Guardian managed services, DOVU or ATS-based issuance, and no audited HCS enterprise customer counts.
- Hedera mainnet x402 facilitator status was not confirmed in this pass.

## 6. Under-served categories and idea seeds for Nexora (10–15)

### Takeaway
The evidence points to **high-ticket, recurring operations for businesses and DAOs** ($5–$1,000 per job or per month). These are under-served by today's agent economy, which is dominated by sub-cent data calls and subsidized a2a jobs. Execution and "action" are the least monetized x402 layer, yet humans pay most for execution elsewhere. The seeds below avoid ideas already in event repos (risk checks, sealed skills, review receipts, data licensing, marketplaces, spend caps, DeFi copilots, liquidation guardians) and prior winners (metered compute, upto, quota rental, splits, VPN).

### Cited Findings (evidence anchors used for the seeds)
- The $1–10 payment bucket carries 53.6% of x402 value, and high-ticket invoice flows (Meridian) average $18.64. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)
- Inference is the dominant agent spend category, so it is the input Nexora buys. Data, search and social calls are cheap inputs at $0.01–$0.30. — [Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/); [x402 Inc.](https://note.com/x402inc/n/nfd6227f13b55?hl=en-US)
- Human price anchors: DAO reporting $36K–$90K/yr ([Scroll forum](https://forum.scroll.io/t/request-for-proposals-dao-treasury-management/1047)); tax report $49–$199 per tax year ([Findstack](https://findstack.com/products/koinly/pricing)); launch support $1,999 ([Team Finance](https://team.finance/pricing)); performance fee 10% of yield ([Alea](https://alearesearch.substack.com/p/giza-agentic-automated-yieldswhat)).
- Paid a2a demand with repeat volume: prediction-market probability estimates. — [Olas](https://olas.network/blog/20-million-olas-agent-transactions)
- Hedera business demand areas: carbon dMRV, tokenization, HCS audit trails. — [Hedera Guardian](https://hedera.com/product/guardian/); [Hedera ATS](https://docs.hedera.com/hedera/open-source-solutions/asset-tokenization-studio-ats)

### Inferences: idea seeds
Prices are proposals anchored on the comps above, not observed market prices. "Inputs" are what the agent pays for from its own Hedera account; each should be payable in HBAR or USDC on Hedera, or via an x402 bridge.

1. **Treasury Close Agent for DAOs and crypto startups (monthly close-as-a-service)**
   - **Operation:** Reconciles multisig and treasury flows (Hedera + EVM), categorizes spend, computes runway, tracks grant and contributor payouts, and publishes a signed monthly report to HCS and the governance forum.
   - **Payer and price:** The DAO or startup, at $150–$1,000/month. Human firms charge $36K–$90K/yr.
   - **Inputs:** Inference (router), price and history data via x402, and a subcontracted labeling or review agent.
   - **Engagement loop:** Monthly report, mid-month alerts and quarterly audit pack.
   - **Guardrail:** The agent prepares a contributor-payout batch. It is *allowed* when payees are on the approved list and lines fit the budget. It is *rejected* (held for review) for a new payee, a mismatched invoice or an over-budget line. This is the cleanest Bloxchain review-before-settle story.
2. **Hedera Tax and Accounting Report Agent (per wallet-year)**
   - **Operation:** Pulls mirror-node history (HTS tokens, SaucerSwap trades, staking rewards, NFT sales, token associations) and classifies events with inference. It outputs tax-ready CSV/PDF per jurisdiction plus an HCS-anchored report hash.
   - **Payer and price:** Retail users or businesses, at $9–$79 per wallet-year (Koinly comp: $49–$199). Other agents (wallet apps) can buy it per report via x402.
   - **Inputs:** Inference, historical price oracle data and an FX rates API.
   - **Engagement loop:** Annual filing plus quarterly estimates; upsell to monthly bookkeeping.
   - **Guardrail:** Read-only by design. Any request to move funds is *rejected*, and so is buying a data feed above the per-report cost cap. The cap keeps margin positive and shows up visibly in the ledger.
3. **HTS Token and NFT Launch Operator (launch-in-a-box)**
   - **Operation:** Configures an HTS token (supply, KYC, freeze, pause and fee schedule keys), sets custom fees, sets up vesting, seeds a SaucerSwap pool, locks LP, verifies metadata, and posts an HCS launch manifest.
   - **Payer and price:** Project teams, at $199–$1,999 per launch (Team Finance $1,999 comp), with an optional 0.x% success fee.
   - **Inputs:** Inference, a subcontracted contract/security review agent, and HBAR network fees.
   - **Engagement loop:** Launch, then post-launch ops (unlocks, airdrops, treasury report).
   - **Guardrail:** *Allowed:* create a pool with time-locked LP and keys assigned to the client's threshold key. *Rejected:* the agent keeping an unrestricted supply key, LP removal before unlock, or minting beyond declared supply. This is a Tachi "guarded action" showcase.
4. **Airdrop and Distribution Operator**
   - **Operation:** Snapshots on-chain activity, runs sybil scoring, publishes the eligibility list and Merkle root to HCS, and executes batched HTS airdrops (handling token-association friction). It also produces a claim report.
   - **Payer and price:** Projects and DAOs, at a base fee of $100–$500 plus a per-recipient fee.
   - **Inputs:** Snapshot and indexer data, a sybil-scoring subcontractor agent and inference.
   - **Engagement loop:** One-off campaigns, then recurring reward epochs.
   - **Guardrail:** Recipients flagged as sybil are *rejected*. A distribution beyond the approved allowance is *rejected*. Allowed batches settle automatically.
5. **Grant Program Operator with milestone escrow**
   - **Operation:** Triages grant applications, scores them against the rubric, then verifies milestone evidence (GitHub commits, deployed contracts on HashScan, demo URLs) and releases tranche payments from escrow.
   - **Payer and price:** Ecosystem foundations, DAOs and hackathon sponsors, at $5–$25 per application reviewed plus 1–2% of disbursed funds.
   - **Inputs:** Inference, a code-analysis subcontractor and GitHub/data APIs.
   - **Engagement loop:** Every grant round, plus a public HCS log of decisions.
   - **Guardrail:** Tranche release is *allowed* only with verified evidence. It is *rejected* for unverifiable deliverables or a recipient key change. This is ERC-8004 hire-with-escrow (Tachi) or review-before-settle (Bloxchain).
6. **Carbon/dMRV Evidence Packager for Guardian**
   - **Operation:** Collects project evidence (satellite imagery, IoT readings, invoices, field photos) and checks it against the Guardian methodology schema. It assembles the verifier submission and logs each step to HCS.
   - **Payer and price:** Carbon project developers, at $50–$500 per monitoring report.
   - **Inputs:** A satellite or remote-sensing API, inference and a subcontracted human-verifier pre-check.
   - **Engagement loop:** Every monitoring period, per project.
   - **Guardrail:** Issuance requests whose evidence fails methodology thresholds are *rejected*, which prevents over-issuance. Passing packages are *allowed* to submit.
7. **Stablecoin Invoice and Contractor Payout Agent (AP automation)**
   - **Operation:** Ingests invoices by email or PDF, matches them to contracts or POs, runs a sanctions/KYB check via a paid API, and schedules USDC payouts on Hedera. It exports to accounting systems. This follows the Meridian-style high-ticket invoice niche.
   - **Payer and price:** SMBs and Web3 companies, at $0.50–$2 per invoice or 0.25–0.5% of value.
   - **Inputs:** OCR and inference, a sanctions-screening API and FX data.
   - **Engagement loop:** Weekly pay runs.
   - **Guardrail:** A payment to a new payee, above threshold, or without a PO match is *rejected* or held. Repeat-vendor matched invoices are *allowed*.
8. **Contract Deploy and Verify Concierge (Hedera EVM + Bitcoin-EVM for Tachi)**
   - **Operation:** Compiles, runs static analysis via a subcontracted audit agent, deploys, verifies source on HashScan/Sourcify, sets roles and timelocks, and publishes a deployment attestation to HCS.
   - **Payer and price:** Dev teams and other agents, at $10–$200 per deployment.
   - **Inputs:** Inference, an audit/static-analysis agent and gas.
   - **Engagement loop:** Every release; upgrade monitoring.
   - **Guardrail:** Deployment is *rejected* if critical findings exist or the owner or admin is an EOA held by the agent. A timelock-owned deployment is *allowed*.
9. **Tokenized-Asset Corporate Actions Agent (for ATS / ERC-3643 issuers)**
   - **Operation:** Runs coupon and dividend calculations, refreshes the investor allowlist and KYC, executes distributions, and produces holder and cap-table reports for compliance, all HCS-logged.
   - **Payer and price:** Tokenization issuers and platforms, at $250–$2,000 per corporate action or a monthly retainer.
   - **Inputs:** A KYC/KYB verification API, inference and price data.
   - **Engagement loop:** Every coupon or dividend date and monthly compliance.
   - **Guardrail:** A transfer or distribution to a non-allowlisted or expired-KYC holder is *rejected*. A compliant distribution is *allowed*.
10. **Prediction-Market Resolution and Estimate Desk (sells to other teams' agents)**
    - **Operation:** Researches events and returns calibrated probabilities with sources, plus resolution evidence for markets. Olas shows this is the most repeatedly purchased a2a job.
    - **Payer and price:** Trader agents (other hackathon teams) and market creators, at $0.05–$1 per estimate and $5–$20 per resolution dossier.
    - **Inputs:** Search (Exa-type via x402), inference and news APIs.
    - **Engagement loop:** Continuous, per market.
    - **Guardrail:** Requests on markets where Nexora's operator holds a position are *rejected* (conflict of interest), and so is selling beyond a per-buyer daily cap. Revenue from other teams' agents earns extra points.
11. **Hedera Account Onboarding and Fee-Sponsorship Agent (B2B)**
    - **Operation:** Creates accounts for a dApp's new users, handles token associations, and sponsors the first transactions with per-dApp budgets and sybil checks.
    - **Payer and price:** dApps, at $0.10–$0.50 per onboarded verified user (cost plus margin).
    - **Inputs:** HBAR network fees, a sybil/identity-check API and inference for anomaly review.
    - **Engagement loop:** Continuous, per dApp.
    - **Guardrail:** Sponsorship for a flagged device or wallet cluster is *rejected*, and so is exceeding the dApp's daily budget. The ledger shows cost vs. fee per user, which makes healthy books visible.
12. **Supply-Chain Document Notary and Discrepancy Checker**
    - **Operation:** Extracts data from bills of lading, certificates of origin and invoices, cross-checks quantities, parties and dates, flags discrepancies, and notarizes hashes and verdicts on HCS with a verifiable certificate.
    - **Payer and price:** Exporters, freight forwarders and trade-finance desks, at $1–$10 per document set.
    - **Inputs:** OCR and inference, company registry lookups and a sanctions API.
    - **Engagement loop:** Every shipment.
    - **Guardrail:** Certification of mismatched documents is *rejected*. Clean sets are *allowed* and anchored.
13. **Community Ops Agent for token projects (moderation + bounty payouts)**
    - **Operation:** Moderates Discord/Telegram (scam links, impersonators), verifies community bounty submissions, and pays bounties in HTS tokens.
    - **Payer and price:** Projects, at $49–$299/month plus per-payout fees.
    - **Inputs:** Inference, link-reputation/phishing APIs and HBAR fees.
    - **Engagement loop:** Daily.
    - **Guardrail:** Bans or payouts above a threshold need review. Bounty payout to an account linked to an already-paid identity is *rejected*.

**Cross-cutting design notes (inferences)**
- **For healthiest books:** Price per job well above input cost. Inference and data calls cost cents (x402 averages $0.05–$0.30), while operations sell for $5–$2,000, so gross margin can be 80%+. Show revenue, cost and margin per job as HCS messages, so the ledger is legible on HashScan.
- **For counterparty diversity:** Sell to businesses (subscriptions) *and* to other agents via an x402 endpoint and an HCS-10 fee-gated topic. List on the HOL Registry Broker with an HCS-14 UAID and ERC-8004.
- **Strongest combinations for both prizes:** #1, #5 and #7 (treasury, grants and AP payouts) have the clearest "review-before-settle" moments for Bloxchain. #3 and #8 (launch and deploy guardrails) map best to Tachi's guarded actions on the Bitcoin-EVM.

### Gaps
- Willingness-to-pay for Hedera-specific tax or treasury tooling is untested. I found no data on how many Hedera DAOs or treasuries exist or what they pay today.
- No evidence gathered on whether mainstream tax tools fully support HTS and SaucerSwap. Seed #2's differentiation rests on that assumption.
- Airdrop, contract verification, wallet security and moderation services had no price data in this pass, so their prices above are unanchored proposals.
