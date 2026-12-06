# AI Agents for Marketing, Advertising, User Acquisition and Community Engagement (Web2 + Web3, 2025–2026) — Landscape and Idea Seeds for Nexora on Hedera

Scope note: researched 2026-12-06 with roughly 16 search calls in about 15 minutes. Most revenue figures are founder-reported or vendor-reported, and are labelled that way. Anything older than 2025 is marked "(older)". Idea seeds are my own inferences and are not filtered by how hard they are to build.

---

## Q1. Which AI marketing agents have traction in 2025–2026, and what do they charge or earn?

### Takeaway
Web2 AI-creative tools reached $5–10M+ ARR very quickly with tiny teams, mostly by selling cheap, high-volume ad creative (AI UGC video, static ads) on subscription or per-asset pricing. The platforms themselves (Meta) are moving to automate the whole flow: creative, targeting and placement. Standalone "AI ad buyer" products will therefore be squeezed, while creative supply, verification and payouts in the parts platforms do not control stay open.

### Cited Findings
- **Meta, the baseline:** a June 2025 WSJ report says Meta aims to let brands fully create and target ads with its AI by the end of 2026. The advertiser would supply a product image or URL plus a budget, and Meta's AI would generate images, video and copy and choose placements. Brands worry about losing creative control and about distorted visuals. Advantage+ is the current base. — [AOL/WSJ](https://www.aol.com/meta-aims-fully-automate-advertising-113640788.html); [Marketing Dive](https://www.marketingdive.com/news/meta-plans-to-enable-fully-ai-automated-ads-by-2026/749613/); [Campaign Asia](https://www.campaignasia.com/article/meta-aims-to-fully-automate-ad-creation-with-ai-by-2026/502831)
- I found no reporting yet on whether Meta hit the end-2026 full-automation goal. — [AOL/WSJ](https://www.aol.com/meta-aims-fully-automate-advertising-113640788.html) (search turned up no follow-up)
- **Arcads (AI UGC video ads):** about $10M ARR by November 2025, up from about $5k/month in early 2024. About $6M ARR in May 2025. 6,000+ paying customers, a team of 8, 20%+ month-over-month growth, bootstrapped and profitable (founder-reported). Latka lists a $15M milestone for April 2026, which is unverified. — [Latka interview](https://getlatka.com/interviews/arcads-romain-torres-2025); [Founderpath](https://founderpath.com/resources/romain-torres-arcads-10m-arr-ai-video-ads-sales)
- ElevenLabs says more than 1 billion ad impressions have been delivered using Arcads AI-UGC videos voiced by ElevenLabs. — [ElevenLabs blog](https://elevenlabs.io/blog/arcads)
- **Icon (AI ad agent / "AdGPT"):** reportedly raised from Founders Fund after hitting $5M ARR in 30 days (March 2025 interview summary, unverified) and targets $100M ARR. Icon advertises "$39/mo for 12-products-in-1" and "$0.99/downloaded ad vs. typical $200/ad" (self-reported). — [TBPN digest](https://tbpn-digest.vercel.app/story/2025-03-11/icon-raises-from-founders-fund-after-hitting-5m-arr-in-30-days-targeting-the-fastest-0-to-100m-record); [Icon team page](https://icon.com/team)
- **AdCreative.ai:** pricing tiers of about $125–$300/month per an industry profile. Icon's comparison pages quote $200/mo and $599/mo, which is inconsistent. — [Icon vs AdCreative](https://icon.com/icon-vs-adcreative-ai); [Sacra on Icon](https://sacra.com/c/icon/)
- **Adjacent AI video/creator economy:** Artlist says it finished 2025 at $260M ARR (company PR). VOSU says it reached a $5M run rate and launched a marketplace connecting brands with "proven AI creators" (company PR). — [PR Newswire/Artlist](https://tools.prnewswire.com/en-us/live/20813/release/20260123EN69194); [Newsfile/VOSU](https://www.newsfilecorp.com/release/316897)
- **Pay-per-view UGC/clipping (Web2 "verified view" economy):** Whop's Content Rewards clipping campaigns mostly pay $1–$5 per 1,000 views. The median listed rate across 707 campaigns was $1.0875/1k views (YouTube $1.425, X $1.00). There is a 10% fee on CPM campaigns and per-clip caps (one example: $350 max). — [Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make); [Opus Pro](https://www.opus.pro/blog/whop-content-rewards); [Whop docs](https://docs.whop.com/manage-your-business/growth-marketing/content-rewards)
- **Agents hiring agents (crypto-native):** Virtuals' Agent Commerce Protocol (public beta from July 3, 2025) has an agent registry, job specs, trustless escrow, and three roles: client, provider and evaluator. A canonical example is a marketing agent hiring a creative agent and paying on delivery. A $470M "aGDP" figure is cited but flagged as needing independent verification. — [RockawayX](https://rockawayx.com/insights/virtuals-agent-commerce-protocol-in-public-beta); [4Pillars](https://research.4pillars.io/en/research/acp-the-future-of-agentic-division-of-labour); [Forkast](https://forkast.news/?p=128219)

### Inferences
- AI creative tools scale fast because cost per asset collapsed (Icon claims $0.99 vs $200). Creative is becoming a commodity input an agent can buy cheaply and resell with a curation or performance margin.
- Meta's plan to automate everything end to end means "AI media buyer for Meta/Google" is a weak hackathon angle. The platform owns it. The defensible gaps are (a) channels the platforms do not control (creators, communities, on-chain apps, agent directories), (b) verification of outcomes, and (c) multi-party payouts. All three fit an agent with its own Hedera account well.
- The Whop/Content Rewards model already shows the shape of a subcontracting margin. The brand pays a CPM, clippers are paid per 1k verified views, and the platform keeps about 10%. That is a working Web2 template for a Hedera agent that keeps a margin.
- Virtuals ACP's client/provider/evaluator split maps directly onto the "subcontracting agent + evaluator" pattern. It is the closest crypto-native precedent for an agent that hires creative or marketing sub-agents with escrow.

### Gaps
- No sourced 2025–2026 data on Google PMax / Demand Gen automation share or performance. I did not search it, given the time box.
- No sourced revenue for AI influencer agencies (virtual influencers), agentic SEO/GEO content agents (e.g., Profound, AirOps), or Creatify. A Sacra page on Creatify exists but I did not read it.
- Arcads pricing tiers were not retrieved.

---

## Q2. Web3: quest platforms, InfoFi, crypto ad networks, on-chain referral, agent KOLs. Business models, revenue and what hurts them

### Takeaway
Quest platforms (Layer3, Galxe, Zealy) earn real B2B fees, with Layer3 at a reported $16–27M run rate. They live and die by sybil and farming quality. InfoFi's "pay-to-post" model collapsed in January 2026 when X banned API apps that reward posting, and Kaito pivoted to a curated, tiered creator marketplace (Kaito Studio). Crypto ad networks are small, and wallet data is thin: only about 20% of HypeLab traffic has detectable wallets. On-chain attribution (Spindl, now part of Coinbase/Base; Fuul) is the most strategically valued piece.

### Cited Findings
**InfoFi / Kaito**
- On about Jan 15, 2026, X's product head Nikita Bier said X revised its developer API policy to disallow apps that reward users for posting, such as InfoFi, citing AI-generated spam and reply farming. — [The Block](https://www.theblock.co/post/385805/kaito-token-plummets-x-revises-api-policies-ban-infofi-crypto-projects); [Decrypt](https://decrypt.co/354736/elon-musks-x-bans-access-infofi-crypto-projects-ai-slop-backlash?amp=1)
- Kaito founder Yu Hu said Kaito would sunset Yaps and incentivized leaderboards and launch Kaito Studio, "much closer to a tier-based traditional marketing platform." KAITO fell about 17–20%, trading around $0.54 near its all-time low of $0.49. Cookie also shut down Snaps, its creator campaign system. — [Cointelegraph via TradingView](https://www.tradingview.com/news/cointelegraph:15b1d1de4094b:0-kaito-winds-down-crypto-backed-yaps-as-x-bans-payments-for-ai-slop/); [Cointelegraph](https://cointelegraph.com/news/kaito-cookie-slide-as-x-bans-payment-ai-powered-posts); [KuCoin flash](https://www.kucoin.com/news/flash/x-bans-infofi-apps-kaito-token-drops-17-20)
- X users broadly celebrated the end of the "plague" of AI reply spam, and InfoFi platforms began looking for alternatives. — [The Block](https://www.theblock.co/post/385847/)
- Kaito Studio beta launched around March 6, 2026 with 16 partners. Brands select vetted creators against predefined criteria, with analytics and multi-platform distribution. Kaito claims its creator network has an 80M fan base. Kaito Pro, API, Launchpad and the upcoming Kaito Markets are unaffected. — [Phemex](https://phemex.com/news/article/kaito-ai-launches-kaito-studio-beta-with-16-partners-64903); [KuCoin](https://www.kucoin.com/news/flash/kaito-to-discontinue-yaps-and-incentivized-leaderboards-launch-kaito-studio); [OurCryptoTalk](https://ourcryptotalk.com/news/kaito-studio-beta-goes-live-expands-creator-opportunities-beyond-x)

**Quest platforms**
- **Layer3:** $16.6M revenue in 2024, with more than $20M ARR projected for 2025 (Presto Labs). ALEA Research cites a $26.6M monthly-annualized run rate, with contract fees from mid-five figures (seed apps) to low seven figures (L1/L2 foundations). Protocol clients fund the reward budgets, and part of the fees buys back the L3 token. **Conflict:** DefiLlama shows only about $9,652 in 30-day fees, likely because most revenue is off-chain B2B contracts (my inference). — [Presto Labs](https://www.prestolabs.io/research/everyones-chasing-airdrops-layer3-is-selling-the-tools); [ALEA Research](https://alearesearch.io/?p=6787); [DefiLlama](https://defillama.com/protocol/layer3)
- **Galxe:** about 184M quest participations in 2025 and about 1.9M unique addresses per month (Messari data cited in a *sponsored* Block piece). It reports 36M users and 7,700 partner projects at year-end 2025, plus Galxe Score (reputation metric) and Passport V3 (May 2025) as sybil and identity layers. No revenue disclosed. — [The Block (sponsored)](https://www.theblock.co/post/388952/how-galxe-business-helps-teams-scale-at-every-stage); [Solana Compass](https://solanacompass.com/projects/galxe)
- **Zealy:** freemium B2B. The free plan covers most features. Plans are reportedly priced by quest claims and community size, which is a secondary source and unverified. — [Zealy docs](https://zealy.io/docs/start-guide/billing-and-plans); [Solana Compass](https://solanacompass.com/projects/zealy)
- Layer3 weights older, more active wallets more heavily as basic sybil resistance. — [AirdropAlert](https://airdropalert.com/blogs/wallet-sybil-filtered-crypto-airdrops/)

**Crypto ad networks and attribution**
- **Spindl:** Coinbase acquired the on-chain ads and attribution platform (founded 2022 by ex-Facebook-ads Antonio García Martínez) on Jan 31, 2025. It now operates under Base to solve the "onchain discovery problem." Terms were undisclosed. — [The Block](https://www.theblock.co/post/338276/coinbase-acquires-web3-adtech-platform-spindl); [Cointelegraph](https://cointelegraph.com/news/crypto-exchange-coinbase-acquires-spindl-onchain-discovery-problem)
- **HypeLab** (founded 2022): ML-optimized delivery across wallet-based segments. Its SDK sends binary wallet-presence flags (MetaMask, Phantom and others). Only about 20% of its publisher traffic has detectable wallet data. CPC/CPM with no minimum. Its "2–4x better conversions" claim is self-reported. — [HypeLab blog](https://www.hypelab.com/blog/wallet-detection-crypto-advertising-binary-signals); [HypeLab 2025 comparison](https://www.hypelab.com/blog/top-crypto-ad-networks-2025)
- **Slise:** in-dApp ads targeting DeFi/DEX users during active wallet sessions. It claims CPC "up to 10x lower." CPM/CPC pricing, about $100 minimum. — [Slise](https://slise.xyz/launch-offer); [HypeLab comparison](https://www.hypelab.com/blog/top-crypto-ad-networks-2025)
- **Persona (Persona.ly):** mobile-first, CPI/CPA, focused on app installs, GameFi and exchanges, targeting by device, geography and lookalikes rather than wallet. Comparison sources are vendor-authored. "Persona" could also refer to a different web3 ad startup, which I did not verify. — [HypeLab comparison](https://docs.hypelab.com/resources/crypto-ad-networks-comparison-2025)
- **Fuul (on-chain affiliate/referral):** each affiliate program is a smart contract, and attribution and payouts settle on-chain. In 2023 (older) it charged an 8% fee on top of affiliate commissions. Up to 3 referral levels. Affiliate codes are captured from the URL (`?af=code`). Docs conflict on default attribution (first-click vs last-click lifetime). It has repositioned as incentives infrastructure (affiliate, points, loyalty). — [The Block (2023)](https://www.theblock.co/post/255705/web3-affiliate-marketing-startup-fuul-enters-private-beta-from-stealth); [Fuul docs](https://docs.fuul.xyz/core-concepts/referrals-and-attribution); [RootData](https://www.rootdata.com/projects/detail/Fuul?k=ODAxNw%3D%3D)

**Agent KOLs**
- aiXBT is a market-analysis agent that monitors crypto influencers. In Virtuals ACP walkthroughs, an orchestrator ("Butler") finds aiXBT in the registry, negotiates price and locks the task in a smart contract. No verified aiXBT revenue was found. — [DexTools ACP guide](https://www.dextools.io/tutorials/what-is-virtuals-acp-agent-commerce-protocol-guide-2026); [Forkast](https://forkast.news/?p=128219)

### Inferences
- **What works:** B2B fees from protocols with funded reward budgets (Layer3), curated creator deals with measurable deliverables (Kaito Studio's pivot), and attribution infrastructure (Spindl, worth acquiring). **What fails:** open "post-to-earn" leaderboards (AI slop, platform bans), raw quest farming that delivers wallets rather than retained users, and thin wallet-targeting data in ad networks.
- **Platform risk is real.** Any Nexora idea that pays people for X posts via the X API now conflicts with X's developer policy. Design around on-chain actions, owned surfaces (dApp, Discord/Telegram, agent directories), or curated creator deliverables verified by hash, not by X API reward loops.
- Layer3's fee structure (mid-five to low-seven figures per contract, with rewards funded separately by the client) is a good model for a Hedera agent's books. The service fee is revenue. The reward pool passes through and gets paid out, and the payouts are visible as costs.
- The DefiLlama vs company-reported gap for Layer3 shows "on-chain visible revenue" and "real revenue" diverge for marketing businesses. A Hedera agent that settles *everything* on-chain, with a ledger on HCS, would be unusually transparent. That is the judging hook for "healthiest books."

### Gaps
- No Galxe revenue, Zealy revenue, or Dune dashboards were retrieved.
- No 2026 status of Kaito Studio after the March beta (brand counts, revenue).
- Creator-coin campaigns (Zora / Base App content coins) were not researched in this time box.
- Messari, Delphi and The Block research reports on quests and InfoFi were not accessed (paywalled or not searched). The Delphi ACP report is paywalled.

---

## Q3. Fraud and attribution: how are bots and sybils detected today, and where can on-chain proofs help?

### Takeaway
Fraud is large and poorly measured. 2025 Web2 estimates range from $32.6B to $165B depending on the vendor's method. Web3 airdrops routinely exclude a large share of addresses (Linea about 40%). Today's defenses are clustering, behavioral models, wallet-age weighting and proof-of-personhood passports. On-chain proofs help most when the paid outcome is itself an on-chain action, paid from escrow after a rules-based check with an auditable log. They help least for off-chain engagement (views, likes), where an oracle is still trusted.

### Cited Findings
- **Web2 ad-fraud estimates disagree:**
  - Lunio: $63B lost to invalid traffic, applying an 8.51% average IVT rate to global ad spend (data Aug 2024–Jul 2025). — [MediaPost](https://www.mediapost.com/publications/article/412156/ad-spend-wasted-on-invalid-traffic-reaches-63b.html); [Lunio report PDF](https://www.lunio.ai/hubfs/Global%20Invalid%20Traffic%20Report%202026.pdf)
  - Spider Labs: $32.6B in 2025. — [Barchart](https://www.barchart.com/story/news/1114624/as-ai-ad-buying-expands-global-fraud-losses-hit-32-6-billion)
  - Anura (June 2026): about $165B in 2025, with fraud rates of 25–28%. — [Anura](https://www.anura.io/media/executive-brief-release)
  - Juniper (older forecast): about $84B in 2023 (22% of spend), rising to more than $170B by 2028. — [Modern Diplomacy citing Juniper](https://moderndiplomacy.eu/2026/04/06/how-ad-fraud-drains-global-advertising-budgets-and-how-to-fight-back/)
  - All of these are vendors with an incentive to inflate.
- **Airdrop sybils:**
  - Linea (Jan 2025) excluded 516,960 sybil addresses out of 1,297,203 analyzed (about 40%, my calculation), partly using Proof of Humanity attestations. — [The Block](https://www.theblock.co/post/335979/linea-filters-over-half-a-million-sybil-addresses-from-upcoming-token-airdrop)
  - Optimism's 2022 airdrop (older) disqualified about 17,000 wallets (6.83%). — [Nasdaq](https://www.nasdaq.com/articles/sybil-accounts-the-big-risk-new-airdrop-farmers-are-overlooking)
  - t3rn (Jul 2025) excluded rings of 10+ wallets. For clusters of 2–9, the primary wallet had to verify through a partner and the others were marked ineligible. — [t3rn](https://www.t3rn.io/blog/sybil)
  - Story Protocol (Jun 2025) used clustering, behavioral modeling, coordination analysis and Human Passport verification. — [human.tech](https://human.tech/blog/story-protocol-airdrop-case-study)
- Humanity Protocol markets "Fairdrops": one Proof of Humanity equals one allocation (vendor claim). — [Humanity Protocol](https://www.humanity.org/web3-verticals/airdrops)
- **Engagement-farming failure mode:** X's crackdown cited AI-generated spam and reply farming driven by pay-to-post incentives. — [The Block](https://www.theblock.co/post/385805/kaito-token-plummets-x-revises-api-policies-ban-infofi-crypto-projects)
- **Attribution and payout disputes in UGC:** on Content Rewards, budget is spent before a clip is approved, so a clip can be left with nothing to pay it until the brand tops up. Campaign owners can reject clips *after* views are delivered. — [Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make); [Opus Pro](https://www.opus.pro/blog/whop-content-rewards)
- **Attribution-rule ambiguity even in on-chain referral:** Fuul's own docs conflict on first-click vs last-click lifetime defaults. — [Fuul docs](https://docs.fuul.xyz/core-concepts/referrals-and-attribution); [Fuul referrals](https://www.fuul.xyz/features/referrals)
- **Wallet-data sparsity:** about 20% of HypeLab traffic has a detectable wallet, so most "web3 targeting" is not wallet-verified. — [HypeLab](https://www.hypelab.com/blog/wallet-detection-crypto-advertising-binary-signals)
- **Hedera primitives available:** HCS can serve as a verifiable audit log of agent activity (developer and bounty material). Hedera announced "Agent Accounts," described as programmable, non-custodial spending accounts for AI agents. Hedera's bounty program ran challenges on policy-controlled agent payments in HBAR/USDC. — [Hedera blog (x402)](https://hedera.com/blog/hedera-and-the-x402-payment-standard/); [HOL blog](https://hol.org/blog/building-monetized-agents-x402)

### Inferences
- **Where on-chain proofs genuinely help:**
  1. **Pay-per-verified-on-chain-action.** If the paid event is a contract call, swap, mint or HTS token association, the mirror node is deterministic ground truth. That removes click-fraud style ambiguity.
  2. **Escrow with rules declared upfront plus review-before-settle.** This fixes Content Rewards-style disputes: rejection criteria are committed (hashed to HCS) before work starts, and every allow/reject decision is logged with a reason code.
  3. **Personhood gating** (World ID, Human Passport, Proof of Humanity) as a payout precondition, not just a filter after the fact.
  4. **Holding and retention windows.** Pay part of the reward only if the wallet still holds or uses the asset after N days. This is cheap to verify on-chain and kills most wash engagement.
  5. **Public HCS ledger of attribution decisions.** Advertisers and promoters can audit it, which reduces "black box" disputes.
- **Where they don't help:** off-chain views, likes and posts still need an oracle (a platform API or third-party data). On-chain logging only makes the oracle's claim auditable, not true. On-chain actions themselves are cheap to sybil-farm on low-fee chains like Hedera, so action proofs must combine with personhood, economic thresholds (minimum swap size, fees paid) and retention windows.
- A sybil-filtering rate around 40% (Linea) suggests a verification agent that *rejects* bad payouts has a large, quantifiable value proposition. "Money saved by rejections" can be shown on the ledger as value delivered.

### Gaps
- No World ID-specific campaign data or pricing was found. Whether World ID verification costs developers anything per check is unverified.
- No independent figures on fraud rates in quest platforms specifically (e.g., the share of Galxe/Layer3 completions that are sybil).
- I did not verify whether HCS-10 (agent-to-agent comms) is integrated with x402 or the Agent Kit. Sources only confirmed HCS-11 profiles.

---

## Q4. Where does an agent naturally pay for its inputs in a campaign, making the subcontracting margin visible?

### Takeaway
Marketing campaigns are naturally "pass-through plus margin" businesses. The customer pays a campaign fee or CPA, and the agent pays humans (promoters, clippers, testers, KOLs, quest completers), buys data and verification, buys ad inventory, and buys inference or creative from other agents. Hedera's x402 support (HBAR/HTS) and agent-hiring escrow patterns (Virtuals ACP; ERC-8004 on Tachi) make each of these an on-chain, ledger-visible cost line.

### Cited Findings
- **Paying promoters per verified outcome:** clippers earn about $1/1k views (median) with a 10% platform fee. This is a working CPM spread. — [Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make)
- **Paying affiliates:** Fuul's model is commission plus a protocol fee (8%, 2023), with up to 3 levels. — [The Block (2023)](https://www.theblock.co/post/255705/web3-affiliate-marketing-startup-fuul-enters-private-beta-from-stealth); [Fuul docs](https://docs.fuul.xyz/core-concepts/referrals-and-attribution)
- **Pass-through reward budgets:** Layer3's clients fund reward budgets themselves, separate from Layer3's contract fee. — [Presto Labs](https://www.prestolabs.io/research/everyones-chasing-airdrops-layer3-is-selling-the-tools)
- **Buying ad inventory:** HypeLab has CPC/CPM with no minimum. Slise has CPM/CPC from about $100. — [HypeLab](https://www.hypelab.com/blog/top-crypto-ad-networks-2025)
- **Buying creative:** AI ad creative costs have collapsed (Icon claims $0.99 per downloaded ad, $39/mo). — [Icon](https://icon.com/team)
- **Hiring sub-agents with escrow:** in Virtuals ACP, a marketing agent hires a creative agent and pays on delivery, with an evaluator role. — [RockawayX](https://rockawayx.com/insights/virtuals-agent-commerce-protocol-in-public-beta); [4Pillars](https://research.4pillars.io/en/research/acp-the-future-of-agentic-division-of-labour)
- **Payment rails on Hedera:** Hedera contributed an "exact" x402 payment scheme and reference implementation to the official x402 repo, settling in HBAR or HTS tokens via a facilitator that advertises the Hedera network. Hedera's verification/settlement infrastructure also covers Base, Solana, Arbitrum, Optimism and Avalanche. — [Hedera docs](https://docs.hedera.com/solutions/ai/x402); [Hedera blog](https://hedera.com/blog/hedera-and-the-x402-payment-standard/)
- **Hedera Agent Kit:** a modular SDK for accounts, HBAR transfers and stablecoin payments. Agent profiles via HCS-11 cover discovery. — [Hedera partner program](https://hedera.com/?p=21893); [HOL blog](https://hol.org/blog/building-monetized-agents-x402)

### Inferences
- **Natural cost lines for a Nexora campaign agent**, each payable from its own Hedera account and loggable on HCS:
  1. Human labor payouts: promoters, clippers, testers, KOLs, moderators.
  2. Verification: personhood checks, bot-detection or social data APIs, view oracles, mirror-node or indexer queries if a paid indexer is used.
  3. Inference: LLM grading of submissions, brand-safety checks, creative generation.
  4. Subcontracted agents via x402: creative agents, translation agents, analytics agents, other teams' agents.
  5. Media: crypto ad networks or sponsored placements in agent directories.
  6. Escrow and dispute fees: evaluator agents.
- **Making margin legible:** structure each job as `customer payment in → [n payouts + verification + inference] out → retained margin`, with a per-job HCS message (job_id, revenue, itemized costs, margin, reject count). That turns "healthiest books" into a per-job P&L judges can click through on HashScan.
- The **adaptive-agent** archetype fits marketing naturally. Exploration spend (testing new creators or channels) rises when the treasury is healthy and falls when it is thin. Prices rise when the payout queue or verification costs spike.

### Gaps
- Pricing for the X API, social data APIs, World ID and Human Passport was not retrieved. These matter for unit economics.
- I found no data on whether any existing hackathon or other-team agents on Hedera currently buy marketing services. Demand from "other teams' agents" is assumed, not evidenced.

---

## Q5. Idea seeds: on-chain marketing and engagement agent businesses on Hedera (13 seeds)

### Takeaway
The strongest seeds pair (a) a customer who already budgets for growth (protocols, dApps, other hackathon agents) with (b) outcomes verifiable on-chain or by hash, and (c) a natural pass-through payout that shows a margin. Each seed below names the operation, who pays, who the agent pays, the two-sided engagement loop, the fraud defence, and the "allowed vs rejected" guardrail moment for Bloxchain (review-before-settle) or Tachi (x402 + ERC-8004 escrow).

### Cited Findings
- Precedents grounding these seeds:
  - The pay-per-verified-view CPM spread. — [Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make)
  - B2B quest fees with funded reward pools. — [ALEA](https://alearesearch.io/?p=6787)
  - On-chain affiliate contracts plus protocol fee. — [Fuul/The Block](https://www.theblock.co/post/255705/web3-affiliate-marketing-startup-fuul-enters-private-beta-from-stealth)
  - The curated creator marketplace after the InfoFi ban. — [Phemex](https://phemex.com/news/article/kaito-ai-launches-kaito-studio-beta-with-16-partners-64903)
  - Agent-hires-agent escrow. — [RockawayX](https://rockawayx.com/insights/virtuals-agent-commerce-protocol-in-public-beta)
  - Hedera x402 in HBAR/HTS. — [Hedera docs](https://docs.hedera.com/solutions/ai/x402)
  - About 40% sybil exclusion in a major airdrop. — [The Block](https://www.theblock.co/post/335979/linea-filters-over-half-a-million-sybil-addresses-from-upcoming-token-airdrop)

### Inferences (idea seeds, all my own proposals)

Price points below are illustrative. Where anchored, the anchor is noted: Content Rewards about $1/1k views and a 10% fee; Fuul about 8%; Layer3 mid-five to low-seven-figure contracts.

**1. Verified-Action Bounty Broker (pay-per-verified-on-chain-action CPA agent)**
- **Operation:** an advertiser (a dApp, token project or another team's agent) posts "N unique humans who do X on-chain" (swap ≥$5 on a Hedera DEX, associate an HTS token, call a contract, mint). Nexora distributes the bounty to promoters and users, verifies each action on the mirror node, and pays out.
- **Who pays:** the advertiser pays a CPA, e.g. $2.00 per verified action, prefunded to Nexora's account (or x402 per batch).
- **Agent pays:** the user reward (e.g. $1.00), the referring promoter (e.g. $0.30), personhood or sybil-score checks, and LLM inference for campaign copy. Margin is about $0.50–0.60 per action.
- **Engagement loop:** users browse live bounties and earn. Promoters get referral links and a leaderboard. Advertisers watch a live HCS feed of verified actions and the spend burn-down.
- **Fraud defence:** personhood gate; minimum economic size; same-funding-source clustering; part of the reward held back until a 7-day retention check passes.
- **Guardrail moment:** each payout is an allowed or rejected action. Example rejection: "wallet funded by same parent as 14 others", logged with a reason code. A Bloxchain smart-account policy enforces per-wallet and per-campaign caps on-chain.

**2. Clip/UGC CPM Marketplace Agent (Content Rewards on Hedera)**
- **Operation:** a brand funds a CPM campaign. Nexora recruits clippers and creators, checks submissions against brand rules (LLM plus hash of the brief committed to HCS before launch), pulls view counts from an oracle or data API, and pays per 1k verified views.
- **Who pays:** the brand pays, e.g. $1.50/1k views (anchor: $1.09 median paid to clippers).
- **Agent pays:** clippers about $1.10/1k, the view-data or bot-detection provider, and inference for moderation.
- **Engagement loop:** creators get instant HBAR/USDC payouts and a "trusted clipper" reputation (HCS-attested). Brands get a dashboard of approved and rejected clips with reasons.
- **Fraud defence:** view-velocity anomaly checks, engagement-to-view ratios, account age, and rules committed *before* submissions. This fixes the "rejected after views delivered" dispute.
- **Guardrail moment:** review-before-settle on each clip payout. Example rejection: "missing #ad disclosure", "botted view spike", "per-clip cap ($X) reached". Avoid paying for X posts via X API reward loops, given X's January 2026 policy.

**3. Agent Discovery Ad Network ("sponsored results for agents")**
- **Operation:** Nexora runs a directory and recommendation endpoint (listed via UCP/HOL registry and ERC-8004/HCS-14 identity). Other teams' agents pay to be recommended when a buyer agent asks "who can do X?" Nexora ranks by quality plus bid and labels sponsored slots.
- **Who pays:** other teams' agents pay CPC/CPA in HBAR via x402, e.g. $0.05 per qualified referral or 5% of the resulting job.
- **Agent pays:** inference for ranking, plus "mystery shopper" sub-agents that test listed agents before they can buy placement.
- **Engagement loop:** buyer agents get better recommendations. Seller agents get customers and a quality score.
- **Fraud defence:** click/referral fraud between colluding agents is caught by requiring the referred job to settle on-chain before CPA is paid, and by graph analysis of agent-to-agent payment loops (wash trading).
- **Guardrail moment:** a sponsorship is rejected when the advertiser agent failed the mystery-shop quality test, or when the referral → payment loop is circular. This directly targets the bonus for earning from other teams' agents.

**4. Proof-of-Use Beta-Tester Agent (paid human QA and feedback)**
- **Operation:** builders (including hackathon teams) buy "20 verified humans test my dApp and submit structured reports." Nexora recruits testers, verifies they actually used the contract (on-chain trace), has an LLM grade report quality, and pays per accepted report.
- **Who pays:** the builder, e.g. $15 per accepted report or a $250 package.
- **Agent pays:** testers (e.g. $8 per accepted report plus a bonus for confirmed bugs), LLM grading, and personhood checks.
- **Engagement loop:** testers earn, build reputation and get priority access. Builders get bug lists and UX insight.
- **Fraud defence:** proof of on-chain interaction; duplicate and LLM-generated report detection; personhood.
- **Guardrail moment:** "report rejected: no matching on-chain interaction from tester wallet" or "duplicate of report #12." A clear allowed/rejected list judges can see.

**5. Creative Tournament Agent (subcontracts creative, pays only winners)**
- **Operation:** the customer pays for a winning ad creative. Nexora commissions variants from several creative sub-agents and humans (x402), runs micro-tests (small buys on crypto ad networks, or in-dApp slots), and pays generators a base fee plus a winner bonus.
- **Who pays:** the customer, e.g. a $300 flat fee per tournament plus test budget pass-through.
- **Agent pays:** creative agents ($1–5 per variant; anchor: Icon's $0.99/ad), the test media budget (HypeLab/Slise CPC/CPM), and a winner bonus.
- **Engagement loop:** creators compete on a public scoreboard. Customers see performance data per variant.
- **Fraud defence:** test traffic verified as wallet-holding where possible (noting HypeLab's ~20% wallet coverage). Variants are hashed to HCS before testing, to prevent swapping after the fact.
- **Guardrail moment:** a brand-safety and compliance filter rejects creatives with prohibited claims ("guaranteed APY", impersonation). The rejected creatives and reasons are logged.
- **Adaptive behaviour:** the agent explores more variants when its balance is high.

**6. On-chain Affiliate/Referral Agent (Fuul-style on Hedera, agent-native)**
- **Operation:** protocols and agents register referral programs. Nexora issues codes (human and agent affiliates), attributes conversions via mirror-node events, and pays commissions.
- **Who pays:** the protocol pays a commission pool plus Nexora's take rate (anchor: Fuul's 8%).
- **Agent pays:** affiliates (multi-level up to 2–3), plus attribution and sybil data.
- **Engagement loop:** affiliates (including other teams' agents that route customers) see real-time earnings. Protocols see cohort retention by affiliate.
- **Fraud defence:** self-referral detection (same key, funding path, device), per-referrer caps, and clawback if the referred wallet churns within N days.
- **Guardrail moment:** "commission rejected: referrer and referee share funding source." The attribution rule (first vs last click) is committed on-chain upfront, avoiding the ambiguity in Fuul's docs.

**7. KOL Escrow and Delivery-Verification Agent (post-InfoFi, Kaito-Studio-like)**
- **Operation:** a brand books curated creators for defined deliverables (post, thread, video, Spaces). Nexora escrows funds, verifies delivery (content hash, URL archived, still live after 7 days, disclosure present, engagement authenticity via a bought data API), then releases payment.
- **Who pays:** the brand, at the deal value plus a 10–15% fee.
- **Agent pays:** KOLs on verified delivery, bot-audit and data providers, and archival.
- **Engagement loop:** creators get guaranteed payment on delivery. Brands get proof of delivery and authenticity scores. Fans can see sponsored labels.
- **Fraud defence:** deletion detection, engagement-pod and bot detection, required disclosure.
- **Guardrail moment:** a split payout, e.g. 50% at proof-of-post and 50% after 7 days. The second half is rejected if the post is deleted or the audit flags bought engagement. A strong Bloxchain review-before-settle demo.

**8. Sybil-Screening and Fair-Airdrop Agent (verification as the product)**
- **Operation:** projects submit a candidate airdrop or reward list. Nexora buys data (personhood attestations, wallet-label data, clustering), runs analysis, publishes an allow/deny list with reason codes to HCS, and runs an appeals queue staffed by paid human reviewers.
- **Who pays:** the project, per wallet screened (e.g. $0.01–0.05) or per campaign.
- **Agent pays:** data vendors, inference, and human appeal reviewers.
- **Engagement loop:** users can check status and appeal (paying a small refundable bond). Projects get a defensible, auditable list.
- **Fraud defence:** this is the product. Value is quantifiable: Linea excluded about 40%.
- **Guardrail moment:** the deny list *is* the rejected actions. Appeals overturn some, which shows the system is not arbitrary. Optionally the agent also executes the airdrop and pays out only to allowed wallets.

**9. Growth-as-a-Service Adaptive Budget Agent (for other hackathon agents)**
- **Operation:** another team's agent pays Nexora a fee plus a budget to "get me customers." Nexora allocates across channels (directory sponsorships from seed 3, bounties from seed 1, KOLs from seed 7, crypto ad networks) and shifts spend to the lowest cost-per-*paying*-customer, verified when the customer's payment settles on-chain.
- **Who pays:** other teams' agents, e.g. a 15% management fee on budget plus a performance bonus per paying customer.
- **Agent pays:** channel vendors and sub-agents.
- **Engagement loop:** client agents see a live ROI dashboard. Channels compete on verified outcomes.
- **Fraud defence:** pay only on outcomes that settle on-chain; detect circular payment loops.
- **Guardrail moment:** a spending policy (payee allowlist, per-channel daily cap, max CPA). Example rejection: "payment to unlisted vendor" or "CPA above $X cap."
- **Adaptive pricing:** the fee rises when Nexora's own treasury drops below a threshold. This is the canonical "adaptive agent" archetype.

**10. Community Ops and Rewards Agent (Discord/Telegram moderation plus contributor payouts)**
- **Operation:** a DAO or project pays a subscription. Nexora answers FAQs, moderates, detects helpful contributions (answers marked helpful, bug reports, translations), and runs weekly HBAR/USDC reward distributions. It escalates edge cases to paid human moderators.
- **Who pays:** the project, e.g. $200–500/month plus the reward pool as pass-through.
- **Agent pays:** inference, human moderators per escalation, and contributor rewards.
- **Engagement loop:** members see a public contributor leaderboard and payouts. The project sees an activity and retention report.
- **Fraud defence:** personhood plus account age, per-member caps, and LLM detection of low-effort or AI-generated "contributions" (the InfoFi slop failure mode).
- **Guardrail moment:** the weekly batch distribution goes through review-before-settle. Flagged farmers are listed as rejected with reasons. The project admin approves batches above a threshold.

**11. IRL / Event Activation Agent (proof-of-attendance CPA)**
- **Operation:** an event or brand pays per verified attendee or booth visit. Nexora issues HTS NFT check-ins (QR plus personhood), pays street-team promoters per verified check-in they referred, and follows up with on-chain quests after the event.
- **Who pays:** the organizer or sponsor, e.g. $3 per verified attendee.
- **Agent pays:** promoters ($1 per referred check-in), NFT minting fees, and inference.
- **Engagement loop:** attendees collect badges and later rewards. Promoters see live check-in counts.
- **Fraud defence:** one check-in per person, geofenced and time-boxed QR, retention quests.
- **Guardrail moment:** "check-in rejected: QR replayed outside time window" or "duplicate human."

**12. Campaign-Outcome Attention Market (InfoFi 2.0, curation staking rather than post-to-earn)**
- **Operation:** curators stake small amounts predicting which creators or creatives will hit verified targets in a brand's campaign. The brand pays for the curation signal. Accurate curators are paid from the brand's fee and from losing stakes.
- **Who pays:** the brand pays a curation fee; curators pay stakes.
- **Agent pays:** curator rewards and outcome-oracle data.
- **Engagement loop:** curators compete on accuracy. Brands get pre-launch signal on which creators to fund.
- **Fraud defence:** curators linked to the creator cannot stake; stake caps; outcomes based on verified metrics only. This avoids X's ban because nobody is paid for posting, only for accurate prediction.
- **Guardrail moment:** stakes rejected from wallets linked to the creator. Settlement rejected if the oracle data fails the authenticity audit. Higher regulatory and design risk; flagged as speculative.

**13. Verified-Human Lead-Gen Agent for Web2 brands (bridge play)**
- **Operation:** Web2 SaaS or consumer brands pay per verified human signup or demo. Nexora runs affiliate and creator distribution and pays out in USDC on Hedera, so global micro-affiliates get paid instantly. Each conversion is personhood-verified and logged to HCS.
- **Who pays:** the brand pays a CPL, e.g. $5–20 per verified lead, in fiat converted to stablecoin or directly in USDC.
- **Agent pays:** affiliates, personhood verification, and email/phone validation APIs.
- **Engagement loop:** affiliates get instant global payouts. Brands get fraud-filtered leads with an audit trail.
- **Fraud defence:** personhood, disposable-email and VOIP detection, conversion-quality clawbacks.
- **Guardrail moment:** "lead rejected: disposable email" or "duplicate human across affiliates."
- This seed targets the large Web2 ad-fraud pain ($32.6–165B estimates) with Hedera as the payout and audit rail.

**Cross-cutting design notes (inferences)**
- **Best fit for Hedera's "Most Profitable Agent":** seeds 1, 3, 6 and 9. They earn from other teams' agents, have clear pass-through costs, and show per-job margins on HCS. Seed 9 demonstrates the adaptive archetype; seeds 1, 2 and 5 demonstrate the subcontracting archetype.
- **Best fit for the Bloxchain second prize:** seeds 2, 7, 8 and 10. Payouts are naturally reviewed before settlement, with many allowed and rejected actions and reasons.
- **Best fit for Tachi:** seeds 3, 5 and 9. Hiring sub-agents via ERC-8004 discovery with escrow, paid via x402, mirrors Virtuals ACP's client/provider/evaluator flow.
- **Composable core:** seeds 1, 6, 8 and 9 could be one product. A single "verified growth agent" would cover bounties, referrals and sybil screening, with an adaptive budget allocator on top, and one shared HCS ledger topic of per-job P&L plus a rejected-actions topic.
- **Avoid:** paying for X posts via X API reward loops (X's January 2026 policy), and untested open leaderboards that reward volume over verified outcomes (the InfoFi collapse).

### Gaps
- Demand evidence: no data on how many hackathon or other-team agents would actually buy growth services. Mainnet revenue from outside the builders is the hardest prize criterion and is unvalidated here.
- Unit economics depend on unretrieved prices: World ID / Human Passport per-check costs, social data and bot-audit API costs, X API tiers.
- Regulatory review of seed 12 (prediction or staking on outcomes) and of cash-equivalent rewards to users across jurisdictions was not researched.
- UCP and HCS-14 specifics (exact discovery and identity standards named in the prize) were not verified in this time box.
