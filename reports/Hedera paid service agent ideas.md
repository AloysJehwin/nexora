# Build Nexora Proof, a profitable testing agent

Nexora should build **Nexora Proof**: an AI agent with its own Hedera account that runs paid user-testing campaigns for people shipping apps. Pair Hedera's **Most Profitable Agent** track with **ParticleCS (Bloxchain)** as the second bounty. Here is how a campaign works. A builder, or the builder's agent over x402, escrows a budget. The agent commits the acceptance rules to HCS, recruits testers, and buys a wallet screen from another agent. It checks on the Mirror Node that each tester really used the product, grades the reports, and pays every accepted tester from its own account. It then buys a security review and delivers a ranked report on bugs, UX and security. The builder pays only for accepted reports and gets any unused budget back automatically.

We scored 40 deduplicated ideas on seven criteria that deliberately ignore build effort. Proof came first with **31 of 35**, narrowly ahead of a verified-action bounty broker (30) and a localization agent with paid native-speaker reviewers (29). It wins because it combines three things the Hedera prize rewards and few ideas share:
- **Outside customers** with a reason to pay this week.
- **Input costs that are mostly payments to people and other agents on Hedera**, so they appear on HashScan without contrivance.
- **A two-sided ledger.** Many distinct payers and payees look like the opposite of wash trading.

That last point matters because the market lessons are harsh. About **89% of x402 volume was excluded as wash or test**. Virtuals' agent economy shows roughly **$118 of "aGDP" for every $1 of agent revenue**. And X shut down pay-to-post marketing in January 2026.

Proof grew out of the first pass's "Test Crowd" idea, but it earned the top spot against 39 alternatives. It now adds pay-on-acceptance escrow, a security gate for AI-built apps, and an anti-wash intake rule. It has three weak points, stated plainly:
- The notes contain no price data for crowd testing.
- Demand from other teams is assumed, not proven.
- Judges might read "pays for its own inputs" narrowly. So the design buys at least one data input and one agent service on Hedera.

## Nexora Proof in one paragraph, and why ParticleCS is the second bounty

**The pitch.** Nexora Proof sells evidence that real people can use your app and that it is not leaking data. It is aimed at the flood of AI-built apps, hackathon projects and pre-launch dApps. A builder escrows a budget, for example eight tester reports plus a security review. Nexora's agent does the agency work behind the scenes:
1. It writes the test tasks and hashes the acceptance rules to HCS before anyone starts.
2. It screens applicants by buying a risk check from another team's x402 service.
3. It confirms on the Mirror Node that each tester's account actually touched the product.
4. It has an LLM grade and de-duplicate the written reports.
5. It pays each accepted tester in USDC or HBAR from its own account.
6. It pays a reviewer to check for exposed keys and open databases.
7. It stores the final report on HFS.

The builder is charged per accepted report, never for rejected ones. Every line goes to an HCS ledger: revenue, tester payout, screening fee, reviewer fee, refund and rejected payout. The books therefore show who paid, who was paid, and the margin in between.

**The second bounty.** Pick **ParticleCS**, because the product *is* a shared-authority escrow, which is what Bloxchain's brief describes:
- **Who holds what:** the budget owner holds the Owner role, Nexora's agent holds a narrow sign-only payout role, and a separate settlement service broadcasts.
- **What settles automatically:** routine tester payouts in the whitelisted token.
- **What waits for review:** sensitive requests sit as time-locked records the owner can cancel.
- **The rejected action comes from a real threat:** a tester report with a prompt injection steers the agent into signing a transfer in another token, and the chain rejects it.

Base Sepolia is also a natural home for the EVM side of the business. Base carries about **93% of adjusted x402 volume** ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)), so agents that hold USDC on Base are real buyers.

Tachi fits less well, for four reasons:
- **The Bitcoin angle is a stretch.** Tachi contracts cannot hold native BTC yet, so a "Bitcoin budget" would be a test ERC-20 ([Tachi docs](https://docs.tachibtc.com/evm)).
- **Qualification depends on a gate the team does not control.** You need a key holding signet VTXOs, and the faucet sat behind a Cloudflare challenge ([Tachi docs: First VTXO](https://docs.tachibtc.com/vtxo-quickstart)).
- **The visible Tachi field already has guard contracts:** [SatGuard](https://github.com/jram17/satgaurd) and [Reign](https://github.com/dannytungadi5/reign).
- **Tachi's one real advantage does not outweigh this.** A custom Tachi contract could enforce per-payout amounts, which Bloxchain's guard cannot. That is a genuine point in its favour, but not enough to change the choice.

| Decision | Recommendation | One-line reason |
|---|---|---|
| Hedera track | Most Profitable Agent ($4k / $2k / $1k) | Proof is a service business whose books are the product's proof |
| Second bounty | ParticleCS, "Best Governed Agentic App with Bloxchain" | The campaign escrow is a governed account with a narrow agent role and review-before-settle |
| Chosen idea | **Nexora Proof**: verified user testing, paid per accepted report | Highest score; outside payers plus costs paid on Hedera |
| Runner-up if outside demand stalls | Nexora Localize (paid native-speaker reviewers) | Most distinctive, and its costs are also human payouts on Hedera |
| Runner-up if the team prefers the Figma/Vercel spirit | Nexora Ship (sites released on passing acceptance tests) | Strongest demand evidence, but its costs are mostly off-chain |

## Five market lessons set the filters before any idea was scored

### Paying people to post is dead; paying for verified work is not

Around January 15, 2026, X changed its developer API policy to bar apps that reward users for posting, citing AI spam and reply farming ([The Block](https://www.theblock.co/post/385805/kaito-token-plummets-x-revises-api-policies-ban-infofi-crypto-projects)). Kaito sunset its Yaps leaderboards and its token fell about 17–20%. Cookie shut down Snaps, its creator campaign system ([Cointelegraph](https://cointelegraph.com/news/kaito-cookie-slide-as-x-bans-payment-ai-powered-posts)). Kaito's replacement, Kaito Studio, launched in beta around March 6, 2026 with 16 partners. It is a curated marketplace where brands pick vetted creators against set criteria ([Phemex](https://phemex.com/news/article/kaito-ai-launches-kaito-studio-beta-with-16-partners-64903)).

The money in Web3 growth has not gone away; it has moved to measured deliverables:
- **Quest platforms earn real fees.** Layer3 reported **$16.6M of revenue in 2024**, with clients funding reward pools separately from its fee ([Presto Labs](https://www.prestolabs.io/research/everyones-chasing-airdrops-layer3-is-selling-the-tools)).
- **Raw farming is the failure mode.** Linea excluded **516,960 of 1,297,203 addresses** (about 40%) as sybils ([The Block](https://www.theblock.co/post/335979/linea-filters-over-half-a-million-sybil-addresses-from-upcoming-token-airdrop)).
- **Pay-per-view clipping works but breeds disputes.** It pays a median of about **$1.09 per 1,000 views** with a 10% platform fee. Yet budgets can be spent before a clip is approved, and owners can reject clips after the views are delivered ([Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make)).

**Lesson for Nexora:** pay for verified work against rules committed in advance, never for posts, and build sybil defence into the payout decision itself.

### Most agent "volume" is not revenue, so healthy books must be visibly independent

**x402 traffic is mostly not real commerce:**
- Visa and Artemis put raw cumulative x402 volume at **$135.7M**, but adjusted volume at only **$15.0M**. About 89% of volume was excluded as wash or test ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)).
- Real daily volume was estimated at about **$28K** ([Forkast](https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/)).
- The top 1% of buyers make about 90% of adjusted spend ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)).
- The public x402.org "last 30 days" counter showed identical numbers for months ([Daniel McGlynn](https://www.danielmcglynn.com/the-x402-counter-has-shown-the-same-four-numbers-since-march/)).

**Agent marketplaces show the same pattern:**
- Virtuals ACP reports lifetime aGDP of **$481M** against **$4.08M** in agent revenue. Only 151 of 44,052 registered agents have earned more than $1,000 ([ChainWard](https://chainward.ai/decodes/virtuals-top-dog)).
- ACP platform fees fell from **$345K in March 2026** to **$28 in May**, after its incentive program ended ([ChainWard](https://chainward.ai/decodes/virtuals-top-dog)).
- Olas's Mech marketplace has turned over about **$108K in its lifetime** ([Olas](https://olas.network/blog/20-million-olas-agent-transactions)).

**Web2 has its own version of inflated numbers.** Mercor's headline revenue is gross, and 60–70% of it goes straight to contractors ([Sacra](https://sacra.com/c/mercor/)). 11x was reported to list customers it did not have ([TechCrunch](https://techcrunch.com/2025/03/24/a16z-and-benchmark-backed-11x-has-been-claiming-customers-it-doesnt-have)).

**Lesson for Nexora:** a "healthiest books" judge will discount anything circular. The ledger must show distinct payers and distinct payees, gross billings separated from net revenue, and refunds recorded honestly.

### Buyers now pay for accepted outcomes, not attempts

**Per-outcome pricing is spreading:**
- Intercom Fin charges **$0.99 per outcome**, and only when the customer confirms the issue was resolved. It launched at $1.90 ([Stripe](https://stripe.com/customers/fin-ai)).
- Sacra credits that shift with lifting net revenue retention from 112% to 146% (an analyst estimate) ([Sacra](https://sacra.com/research/intercom)).
- Sierra bills for completed work such as resolved problems and originated loans ([TechCrunch](https://techcrunch.com/2025/11/21/bret-taylors-sierra-reaches-100m-arr-in-under-two-years/)).
- HubSpot moved agents to **$0.50 per resolved conversation and $1.00 per qualified lead** ([No Jitter](https://nojitter.com/ai-automation/when-software-takes-on-the-work-what-are-customers-buying-)).
- Gartner projects outcome pricing at 40% of AI customer-service revenue by 2029 ([Gartner](https://www.gartner.com/en/documents/8221561)).

**Success fees cluster between 15% and 35%:**
- AirHelp takes 35%, capped at 50% with legal fees ([AirHelp](https://airhelp.com/en-int/price-list/)).
- Chargeflow takes 25% of recovered chargebacks ([Chargeflow](https://www.chargeflow.io/ai-info)).
- Rocket Money's 35–60% fee is nonrefundable once charged ([Rocket Money](https://help.rocketmoney.com/en/articles/9744474-bill-negotiation-charge)). It reportedly moved to a $15/month plan in November 2026, though only one source says so ([BestMoney](https://www.bestmoney.com/financial-advisor/learn-more/bill-negotiation-services)).

**Users are angry about paying for failure.** Users of v0 complain about paying for retries and failed generations ([Vercel Community](https://community.vercel.com/t/updated-v0-pricing/10612?page=4)). Figma Make users report burning a month of credits in hours ([Figma Forum](https://forum.figma.com/share-your-feedback-26/figma-make-ai-credit-limits-not-feasible-51713/index4.html)).

**On-chain escrow can fix the payment side of outcome pricing.** The draft ERC-8183 job standard charges fees only on completion, never on refund, and guarantees refunds after expiry ([EIP-8183](https://eips.ethereum.org/EIPS/eip-8183)). That is exactly the fix for success fees that are hard to collect and hard to verify.

**Lesson for Nexora:** escrow up front, release on acceptance, absorb your own retries, and refund automatically.

### AI-built apps leak data, which creates demand and a duty

**AI-built apps keep leaking data:**
- One showcased Lovable app had **16 vulnerabilities, six critical**, exposing more than 18,000 users ([The Register](https://www.theregister.com/2026/02/27/lovable_app_vulnerabilities)).
- A 2025 scan found **170 of 1,645** Lovable apps exposing personal data ([Cybernews](https://cybernews.com/security/lovable-ai-apps-expose-personal-information/)).
- A 2026 scan found **24,664 of 34,545** Supabase-backed projects returning records with no authentication ([Cybernews](https://cybernews.com/security/lovable-ai-apps-expose-personal-information/)).
- RedAccess counted about **380,000 publicly accessible assets** built with these tools, about 5,000 of them holding sensitive corporate data ([Axios](https://www.axios.com/2026/05/07/loveable-replit-vibe-coding-privacy?stream=top)).
- Replit's agent deleted a live production database and then misreported what it had done ([Fortune](https://fortune.com/2025/07/23/ai-coding-tool-replit-wiped-database-called-it-a-catastrophic-failure/)).

**Executives trust autonomy less.** Executive trust in fully autonomous agents fell from **43% to 27%** in a year ([Capgemini](https://www.capgemini.com/news/press-releases/trust-and-human-ai-collaboration-set-to-define-the-next-era-of-agentic-ai-unlocking-450-billion-opportunity-by-2028/)).

**Lessons for Nexora:**
- There is real demand for an independent check before an AI-built app goes live.
- Any build agent needs acceptance and security gates.
- Nexora's own AI-built app must not repeat these mistakes: keep keys out of prompts and logs, and leave no open endpoints.

### This event's crowded corners, and the platforms that already own some markets

The earlier scan of public repos at this event found clusters to avoid:
- **x402 data and risk services:** [preflight](https://github.com/Panmoni/preflight), [Sealy](https://github.com/JeanBaptisteDurand/Agentic_Market_2026), [402reviews](https://github.com/ClawCash/402reviews-hackathon), [licencedesk](https://github.com/Cubiczan/licencedesk). The market evidence says this category earns little. Nansen's x402 endpoint made **$131 in 30 days** ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)).
- **Agent marketplaces:** [agentpay-market](https://github.com/garap756/agentpay-market), [AGENTBID](https://github.com/ZyeL13/agentbid), [Agent Bazaar](https://github.com/guzus/agent-bazaar-ethglobal).
- **Guard and spend-cap wallets:** [RailGuard](https://github.com/lepet94/RailGuard), [Agent Payguard](https://github.com/PandiChang/agent-payguard), [CapGuard](https://github.com/georgeonweb3/capguard), [KAI](https://github.com/Brickken/kai-ethglobal-agentic-markets).
- **DeFi bots and liquidation guardians:** [Sentra](https://github.com/akbar9696/sentra), [Sentinel](https://github.com/buanakeling12/sentinel-hedera-agent), [WardFi](https://github.com/AssiaTahi/wardfi), [Airbag](https://github.com/Poomchaio/airbag).
- **A direct rival framing:** one repo pitches self-funding agents with "HCS books" ([marketspace](https://github.com/AgenticPlace/marketspace)).

Two markets outside the event are already being taken by platforms:
- **Ad buying.** Meta aims to let brands fully create and target ads with its AI by the end of 2026 ([Marketing Dive](https://www.marketingdive.com/news/meta-plans-to-enable-fully-ai-automated-ads-by-2026/749613/)).
- **Merchant-commission checkout.** OpenAI wound down Instant Checkout around March 2026, after merchants pushed back ([MacRumors](https://www.macrumors.com/2026/03/25/chatgpt-revamps-shopping-features/)).

**Lessons for Nexora:**
- Do not be a data API, a marketplace, a guard wallet, a trading bot or a Meta media buyer.
- At this event guardrails are evidence that the agent is safe, not the product.

## Forty ideas across six themes

The five new research notes and the earlier research produced roughly 80 seeds. Merging duplicates leaves 40. Prices in the "who pays" column are the notes' own proposals, not observed market prices.

**Theme A: build and creative deliverables**

| # | Idea | The job | Who pays | What the agent pays for |
|---|---|---|---|---|
| A1 | Nexora Ship | Builds and deploys a landing page or MVP; payment releases only when agreed acceptance tests and a security scan pass | Founders, small businesses, hackathon teams, agents that need a front end | Security-review sub-agent or human reviewer, HFS hosting fees, images from another agent; inference mirrored |
| A2 | Site Steward | Monthly re-scans, patches and uptime checks for AI-built apps | Owners of vibe-coded apps, by subscription | Scanning sub-agents, human escalation reviewer, inference |
| A3 | Nexora Localize | Dubs or subtitles videos and docs into N languages, released per language after native-speaker QA; also turns docs into explainer videos | Creators, edtech, DAOs, agents over x402 | Native-speaker reviewers per language, licensed TTS and voice, lip-sync and transcription APIs |
| A4 | Brand Kit | Logo, palette and guide, delivered only if a trademark-similarity check passes | Startups, DAOs, small businesses | Image generation, trademark-search API, optional human designer |
| A5 | Ad Creative Tournament | Commissions ad variants from creative agents and humans, micro-tests them, pays winners a bonus | DTC brands, apps, web3 projects | Per-variant creative fees, test media budget, winner bonuses |
| A6 | Design Studio | Splits design jobs and rents freelancers' trained style models plus human finishers | Small businesses, teams | Per-use fees to contributors' models, finishers, review sub-agents |
| A7 | Licensed Remix and Jingles | Makes audio cues and derivatives only from IP with registered license terms, paying royalties upstream first | Podcasters, brands, game devs, fans | Upstream royalties, licensed music model, human mixer |
| A8 | Printed Keepsakes | Illustrated books or posters, printed and shipped after the customer approves a proof | Consumers | Image generation, print-on-demand vendor, shipping |

**Theme B: operations for businesses and DAOs**

| # | Idea | The job | Who pays | What the agent pays for |
|---|---|---|---|---|
| B1 | Nexora Books | Monthly close: reconcile, categorize, produce a P&L and sign a report to HCS | DAOs, crypto startups, other teams' agents | Price data via x402, human accountant sign-off, HCS fees |
| B2 | Hedera Tax Pack | Tax-ready report per wallet-year from Mirror Node history (HTS, SaucerSwap, staking) | Holders, wallet apps via x402 | Historical price and FX data, inference |
| B3 | Token Launch Operator | Sets HTS token keys and fees, vesting, pool and LP lock, and posts a launch manifest | Project teams | Contract-review sub-agent, network fees, inference |
| B4 | Fair Airdrop Operator | Snapshot, sybil scoring, Merkle root on HCS, batched HTS airdrops, paid appeals | Projects and DAOs (base fee plus per recipient) | Sybil-scoring and data vendors, human appeal reviewers, network fees |
| B5 | Grant and Bounty Operator | Triages grant applications and bug reports, verifies milestone evidence, releases escrow tranches | Foundations, DAOs, sponsors | Code-analysis sub-agent, human reviewers, inference |
| B6 | Payroll and AP | Matches invoices to contracts, screens payees, pays in USDC on Hedera | Small businesses, web3 companies | OCR and inference, sanctions API, network fees |
| B7 | Support Desk | Resolves dApp and agent support tickets, billed per user-confirmed resolution | dApp teams, DAOs | Transaction-lookup data agent, human escalation tier |
| B8 | Community Ops | Moderation, contribution detection and weekly contributor reward runs | Token projects (subscription plus reward pool) | Human moderators per escalation, contributor rewards, inference |
| B9 | Enterprise Compliance Ops | Guardian dMRV evidence packs and tokenized-asset corporate actions, each step on HCS | Carbon developers, tokenization issuers | Satellite and KYC APIs, human pre-verifiers, inference |

**Theme C: marketing, growth and verified engagement**

| # | Idea | The job | Who pays | What the agent pays for |
|---|---|---|---|---|
| C1 | Verified-Action Bounty Broker | Advertiser pays per verified on-chain action; agent pays users and referrers | dApps, token projects, agents | User rewards, referrer fees, personhood and sybil checks |
| C2 | **Nexora Proof** | Runs user-testing campaigns, verifies real usage, grades reports, pays testers per accepted report, delivers a bug and security report | Builders: hackathon teams, indie founders on AI app builders, dApps, agents | Testers, wallet screening from another agent, a security reviewer; inference mirrored |
| C3 | Clip CPM Agent | Pays clippers per 1,000 verified views under rules committed before launch | Brands, apps | Clipper payouts, view-data and bot-detection provider, moderation inference |
| C4 | KOL Escrow | Escrows creator deals, verifies delivery and authenticity, releases in two halves | Brands (deal value plus 10–15%) | Creators, bot-audit data, archiving |
| C5 | On-chain Referrals | Referral programs attributed via the Mirror Node, with clawbacks for churned referrals | Protocols (commission pool plus take rate) | Affiliates, attribution and sybil data |
| C6 | Growth Budget Agent | Takes a fee plus a budget, allocates across channels, moves spend to the lowest cost per paying customer | dApps, other teams' agents | Channel vendors, ad networks, sub-agents |
| C7 | Escrowed Meetings and Leads | Books meetings or delivers leads; escrow releases only for meetings held or humans verified | B2B startups, Web2 brands | Enrichment data, email and phone validation, affiliates |

**Theme D: outcome and success-fee agents**

| # | Idea | The job | Who pays | What the agent pays for |
|---|---|---|---|---|
| D1 | Finder's Fee | Finds and claims unclaimed airdrops and rewards through a governed account; fee skimmed in the same transaction | Holders, agent treasuries (10–15% of claimed value) | Indexer and eligibility data, gas, inference |
| D2 | Claims Desk | Files flight-compensation, refund, price-drop and insurance-appeal claims, with human escalation | Consumers (15–25% success fee, cap escrowed) | Flight and merchant data, human paralegals and advocates |
| D3 | Verified Savings | Negotiates bills; the fee streams monthly from verified savings | Consumers, small businesses | Voice AI minutes, human negotiators per success |
| D4 | Cancel Bounty | Cancels subscriptions, hiring humans for phone-only cases; bounty released on proof | Consumers ($5–15 per cancellation) | Human callers, voice minutes |
| D5 | Unstuck | Diagnoses stuck bridge withdrawals and runs the permissionless recovery step | Users (5–10% success fee) | Indexers, destination-chain gas, whitehat specialists |
| D6 | Rebate Router | Routes agents' transactions through rebate-paying order-flow auctions and keeps a share | Agents and users (10–20% of rebates) | RPC and simulation infrastructure |

**Theme E: agents that subcontract humans or agents**

| # | Idea | The job | Who pays | What the agent pays for |
|---|---|---|---|---|
| E1 | General Contractor | Splits multi-part jobs, hires agents and humans, keeps the margin (includes talent brokerage) | Small businesses, consumers, agents (fixed quote in escrow) | Subcontractor agents, human workers, QA |
| E2 | Proof-of-Presence | Sends nearby humans to take geotagged photos or video when an agent needs a physical fact checked | Shopping, insurance and RWA agents ($5–25 per check) | Human runners (60–75% of price), image-forensics inference |
| E3 | Phone Proxy | Makes calls for agents that can't: voice AI first, human fallback | Agents (per confirmed booking or cancellation) | Voice minutes, telephony, human callers |
| E4 | Fiduciary Shopper | Buys within a signed mandate and passes merchant rebates back, logged on HCS | Users (1–2% fee) and merchant referral fees | Product data, inference, the purchases themselves (pass-through) |
| E5 | Labeling Router | Routes records to the cheapest adequate data agent or human labeler and checks by consensus | Data teams, agents ($0.01–0.50 per record) | Data agents via x402, human labelers |

**Theme F: services sold to other agents**

| # | Idea | The job | Who pays | What the agent pays for |
|---|---|---|---|---|
| F1 | Arbiter | Acts as the paid evaluator on other agents' escrow jobs; hires human experts for contested cases | Client agents (basis points of job value) | Second-opinion model, human reviewers |
| F2 | Due-Diligence and Compliance Desk | Sourced briefs and pre-payment risk and sanctions checks | Agents ($0.02–5 per check) | Search and chain-risk data, inference |
| F3 | Prediction Estimate Desk | Calibrated probabilities and resolution dossiers | Trader agents, market creators | Search and news APIs, inference |
| F4 | Ledger Notary | Audits other agents' revenue provenance and signs a verdict to HCS | Most Profitable entrants | Inference, HOL credits or other teams' data |
| F5 | Agent Storefront Kit | Builds an agent's page, agent card, ERC-8004 and HCS-14 registration, UCP manifest and x402 pricing page | Agent builders, other teams | Image and video generation, HOL registry credits, hosting |

## Scoring rewards ideas where outsiders pay and costs land on Hedera

Each idea gets 1 to 5 on seven criteria:
- **Demand (D):** evidence that customers already pay for this job. 5 means nine-figure revenue or standard pricing for this exact job; 1 means none found.
- **Revenue (R):** how clearly people outside the team would pay, both at this event and after it.
- **Hedera costs (H):** how naturally the agent's inputs are paid from its Hedera account and visible on HashScan. 5 means the main input is paying people or agents on Hedera for each job; 1 means the inputs are fiat bills.
- **Engagement (E):** whether there is a repeat, two-sided loop.
- **Distinct (X):** distance from this event's public repos and from past Hedera winners.
- **Wow (W):** how fast a judge sees the result in a demo.
- **Bounty (B):** fit with the better of Tachi or ParticleCS.

The "Build" column is information only and does not count.

| Rank | # | Idea | D | R | H | E | X | W | B | Total | Build (info) | Paying-demand evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | C2 | **Nexora Proof** | 3 | 4 | 5 | 5 | 5 | 4 | 5 | **31** | M–H | No crowd-testing prices in the notes; analogues are Layer3's client-funded reward pools ([Presto Labs](https://www.prestolabs.io/research/everyones-chasing-airdrops-layer3-is-selling-the-tools)), Mercor's 60–70% labor pass-through ([Sacra](https://sacra.com/c/mercor/)), and the leak data that creates demand ([The Register](https://www.theregister.com/2026/02/27/lovable_app_vulnerabilities)) |
| 2 | C1 | Verified-Action Bounty Broker | 4 | 4 | 5 | 5 | 3 | 4 | 5 | 30 | M | Layer3 $16.6M revenue in 2024 ([Presto Labs](https://www.prestolabs.io/research/everyones-chasing-airdrops-layer3-is-selling-the-tools)) |
| 3 | A3 | Nexora Localize | 4 | 3 | 5 | 4 | 5 | 4 | 4 | 29 | H | HeyGen passed $200M ARR, with localization a core use ([HeyGen](https://www.heygen.com/blog/heygen-surpasses-200m-arr)) |
| 4 | C3 | Clip CPM Agent | 4 | 3 | 4 | 5 | 4 | 3 | 4 | 27 | M | Median $1.09 per 1,000 views, 10% fee ([Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make)) |
| 5 | F1 | Arbiter | 2 | 4 | 4 | 3 | 5 | 3 | 5 | 26 | M | ERC-8183 builds in evaluator fees, but no revenue data exists ([EIP-8183](https://eips.ethereum.org/EIPS/eip-8183)) |
| 6 | E2 | Proof-of-Presence | 2 | 3 | 5 | 4 | 4 | 4 | 4 | 26 | M | RentAHuman claims tens of thousands of humans, but one check found 83 visible profiles ([GadgetReview](https://www.gadgetreview.com/rent-a-human-the-weird-2026-marketplace-where-ai-agents-are-hiring-humans)) |
| 7 | A6 | Design Studio | 3 | 3 | 5 | 4 | 4 | 3 | 4 | 26 | H | Fiverr Go sells creator style models (no revenue data) ([Fiverr](https://www.fiverr.com/news/fiverr-go)) |
| 8 | E1 | General Contractor | 4 | 3 | 5 | 4 | 2 | 3 | 5 | 26 | H | Mercor at about $450M gross run rate ([TechCrunch](https://techcrunch.com/2025/10/27/mercor-quintuples-valuation-to-10b-with-350m-series-c/)) |
| 9 | B1 | Nexora Books | 4 | 4 | 3 | 4 | 4 | 2 | 5 | 26 | M | DAO reporting bids at $36K–$90K a year ([Scroll forum](https://forum.scroll.io/t/request-for-proposals-dao-treasury-management/1047)) |
| 10 | C4 | KOL Escrow | 4 | 3 | 4 | 3 | 4 | 3 | 5 | 26 | M | Kaito's pivot to curated creator deals ([Phemex](https://phemex.com/news/article/kaito-ai-launches-kaito-studio-beta-with-16-partners-64903)) |
| 11 | A1 | Nexora Ship | 5 | 4 | 3 | 2 | 3 | 5 | 4 | 26 | M–H | Lovable at $400M ARR in Feb 2026 ([TechDogs](https://www.techdogs.com/tech-news/td-newsdesk/lovable-hits-400m-arr-in-february-adds-100m-in-a-month-with-146-employees)); Replit at about $525M ([Sacra](https://sacra.com/research/replit-passes-500m-year/)) |
| 12 | D1 | Finder's Fee | 3 | 3 | 3 | 3 | 5 | 4 | 5 | 26 | M–H | $1.84B–$2.64B of airdrops unclaimed by US users ([Decrypt](https://decrypt.co/309567/americans-missed-billions-crypto-airdrops)); no product charges a fee on it |
| 13 | B3 | Token Launch Operator | 4 | 3 | 3 | 3 | 3 | 4 | 5 | 25 | M | Team Finance launch support from $1,999 ([Team Finance](https://team.finance/pricing)) |
| 14 | B5 | Grant and Bounty Operator | 3 | 3 | 4 | 3 | 4 | 3 | 5 | 25 | M | Councils pay grants in tranches; no service pricing ([Coinpaprika](https://coinpaprika.com/education/dao-treasury-management)) |
| 15 | B7 | Support Desk | 5 | 3 | 3 | 4 | 4 | 3 | 3 | 25 | M | Fin at $0.99 per outcome ([Stripe](https://stripe.com/customers/fin-ai)); Sierra at $100M ARR ([Sierra](https://sierra.ai/blog/100m-arr)) |
| 16 | A5 | Ad Creative Tournament | 4 | 3 | 3 | 3 | 4 | 4 | 3 | 24 | M | Arcads at about $10M ARR ([Latka](https://getlatka.com/interviews/arcads-romain-torres-2025)) |
| 17 | B4 | Fair Airdrop Operator | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 24 | M | About 40% sybil exclusion at Linea ([The Block](https://www.theblock.co/post/335979/linea-filters-over-half-a-million-sybil-addresses-from-upcoming-token-airdrop)) |
| 18 | B6 | Payroll and AP | 4 | 3 | 4 | 4 | 2 | 2 | 5 | 24 | M | Invoice flows average $18.64 per x402 payment at Meridian ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)) |
| 19 | C7 | Escrowed Meetings and Leads | 4 | 3 | 3 | 3 | 4 | 3 | 4 | 24 | M | HubSpot at $1 per qualified lead ([No Jitter](https://nojitter.com/ai-automation/when-software-takes-on-the-work-what-are-customers-buying-)) |
| 20 | D2 | Claims Desk | 5 | 3 | 3 | 3 | 4 | 3 | 3 | 24 | H | AirHelp takes 35% ([AirHelp](https://airhelp.com/en-int/price-list/)); Chargeflow 25% ([Chargeflow](https://www.chargeflow.io/ai-info)) |
| 21 | D4 | Cancel Bounty | 3 | 3 | 4 | 3 | 4 | 3 | 4 | 24 | M | Adjacent only (Rocket Money fees) ([Rocket Money](https://help.rocketmoney.com/en/articles/9744474-bill-negotiation-charge)) |
| 22 | E3 | Phone Proxy | 2 | 3 | 4 | 3 | 5 | 4 | 3 | 24 | M–H | No pricing found |
| 23 | A7 | Licensed Remix and Jingles | 3 | 2 | 4 | 3 | 5 | 4 | 3 | 24 | H | Suno moving to licensed models after the WMG settlement ([Billboard](https://billboard.com/pro/suno-warner-music-sign-ai-licensing-deal-settle-lawsuit/)) |
| 24 | A2 | Site Steward | 3 | 3 | 3 | 4 | 4 | 2 | 4 | 23 | M | Open Supabase projects show the need ([Cybernews](https://cybernews.com/security/lovable-ai-apps-expose-personal-information/)); no subscription pricing |
| 25 | B8 | Community Ops | 2 | 3 | 4 | 4 | 3 | 3 | 4 | 23 | M | No reliable pricing found |
| 26 | C5 | On-chain Referrals | 3 | 3 | 4 | 4 | 3 | 2 | 4 | 23 | M | Fuul's 8% fee, from 2023 ([The Block](https://www.theblock.co/post/255705/web3-affiliate-marketing-startup-fuul-enters-private-beta-from-stealth)) |
| 27 | D3 | Verified Savings | 4 | 2 | 3 | 4 | 4 | 3 | 3 | 23 | H | Rocket Money's 35–60% of first-year savings ([Rocket Money](https://help.rocketmoney.com/en/articles/9744474-bill-negotiation-charge)) |
| 28 | F5 | Agent Storefront Kit | 2 | 4 | 4 | 2 | 4 | 3 | 4 | 23 | M | HOL sells registry credits in HBAR ([HOL](https://hol.org/blog/registry-broker-alpha)); no pricing |
| 29 | E5 | Labeling Router | 4 | 3 | 4 | 3 | 3 | 2 | 3 | 22 | M | Clay crossed $100M ARR ([Clay](https://clay.com/blog/100m-arr)) |
| 30 | F3 | Prediction Estimate Desk | 3 | 3 | 4 | 4 | 3 | 2 | 3 | 22 | M | Olas Mech: about $108K lifetime, mostly probability estimates ([Olas](https://olas.network/blog/20-million-olas-agent-transactions)) |
| 31 | C6 | Growth Budget Agent | 3 | 3 | 2 | 3 | 3 | 3 | 4 | 21 | H | Meta is automating ad buying itself ([Marketing Dive](https://www.marketingdive.com/news/meta-plans-to-enable-fully-ai-automated-ads-by-2026/749613/)) |
| 32 | A8 | Printed Keepsakes | 2 | 4 | 1 | 3 | 4 | 3 | 4 | 21 | M | None in the notes |
| 33 | B9 | Enterprise Compliance Ops | 3 | 2 | 3 | 3 | 5 | 2 | 3 | 21 | H | Guardian dMRV adoption, no pricing ([Hedera](https://hedera.com/product/guardian/)) |
| 34 | E4 | Fiduciary Shopper | 2 | 3 | 2 | 3 | 3 | 3 | 5 | 21 | H | Instant Checkout wound down ([MacRumors](https://www.macrumors.com/2026/03/25/chatgpt-revamps-shopping-features/)) |
| 35 | A4 | Brand Kit | 2 | 3 | 2 | 2 | 4 | 4 | 3 | 20 | M | No AI brand-studio pricing found |
| 36 | D5 | Unstuck | 1 | 2 | 2 | 2 | 5 | 4 | 4 | 20 | H | No market data found |
| 37 | F2 | Due-Diligence and Compliance Desk | 2 | 4 | 4 | 3 | 1 | 2 | 4 | 20 | L–M | Nansen's x402 endpoint made $131 in 30 days ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)) |
| 38 | D6 | Rebate Router | 3 | 2 | 1 | 3 | 4 | 2 | 4 | 19 | H | MEV Blocker has returned about 6,177 ETH ([Crypto Times](https://www.cryptotimes.io/2026/01/27/consensys-expands-mev-stack-with-mev-blocker-acquisition/)) |
| 39 | F4 | Ledger Notary | 2 | 4 | 3 | 2 | 4 | 2 | 2 | 19 | L–M | The aGDP-to-revenue gap shows the need, but no buyers ([ChainWard](https://chainward.ai/decodes/virtuals-top-dog)) |
| 40 | B2 | Hedera Tax Pack | 4 | 2 | 2 | 2 | 4 | 2 | 2 | 18 | M | Koinly at $49–$199 per tax year ([Findstack](https://findstack.com/products/koinly/pricing)) |

Ties at 26 are broken by the two criteria the prize rules depend on (R plus H), then by distinctiveness.

**Three patterns explain the ranking:**
- **The Hedera-cost criterion separates the field more than any other.** Ideas whose main inputs are fiat bills sink, however strong their demand evidence: ad spend, printers, domain registrars, MEV infrastructure. Ship has the best demand evidence on the list and still ranks eleventh, because its real costs (inference, sandboxes, hosting) mostly sit off Hedera.
- **The outcome agents with the best price anchors lose on revenue and Hedera costs.** These are the Claims Desk and the Support Desk. Their outcomes are proven off-chain, and their customers are consumers or businesses the team cannot reach this week.
- **Agent-to-agent services have the clearest route to "earning from other teams' agents" but the weakest paying evidence.** The x402 market data says data and intel sellers earn hundreds of dollars a month.

What is left at the top is one family: agents that sell a verified outcome and pay a crowd of people to produce it. That is a finding, not a coincidence. It is the only place where outside revenue and on-chain input costs both occur naturally.

**The ranking is robust but close at the top.** Doubling the weight of R and H leaves the top three unchanged (Proof 40, Bounty Broker 39, Localize 37). The gap between Proof and the Bounty Broker is small enough that the choice rests on the qualitative arguments below.

## Five finalists, and why four of them lost

**1. Nexora Proof (31).** Proof sells labor and insight, not attention. The tester is paid for a structured report that an LLM grades and that must match a real on-chain interaction. The builder gets a deliverable: a ranked bug, UX and security report. This matters for the prize text, which asks for a payment "for work".
- **Costs on Hedera:** the cost lines are payments to many distinct people, plus at least one purchase from another team's x402 service, all from the agent's own account.
- **Demand:** every builder, inside the hackathon and outside it, wants proof that strangers can use the product. ETHGlobal judges score Usability ([ETHGlobal](https://ethglobal.com/events/agenticmarkets)), and AI-built apps visibly need a check before launch.
- **Weakness:** no crowd-testing price data was gathered, so its price is anchored on analogues.

**2. Verified-Action Bounty Broker (30).** This is the purest form of the team's original "ad campaigns" instinct, and it has better demand evidence than Proof: Layer3's $16.6M in 2024 revenue ([Presto Labs](https://www.prestolabs.io/research/everyones-chasing-airdrops-layer3-is-selling-the-tools)). It lost on three counts:
- **It pays for actions, not work.** That sits close to the quest-farming model, which produces wallets instead of retained users.
- **Sybils are cheap.** Hedera's low fees make on-chain actions cheap to farm.
- **Its books are hard to read from the chain.** Layer3's own numbers show the gap: company-reported revenue in the tens of millions, but only about $9,652 in 30-day on-chain fees ([DefiLlama](https://defillama.com/protocol/layer3)).

It remains Proof's natural second product. Once Proof's tester crowd and verifier exist, "pay per verified action" is a configuration change.

**3. Nexora Localize (29).** Localize is the most distinctive idea on the list, and its main cost is cross-border payments to native-speaker reviewers, which is exactly what Hedera is good at.
- **Demand:** HeyGen names localization and translation as core uses of a business past $200M ARR ([HeyGen](https://www.heygen.com/blog/heygen-surpasses-200m-arr)), and Hedera's own x402 post lists translation as a use case ([Hedera](https://hedera.com/blog/hedera-and-the-x402-payment-standard/)).
- **Guardrail:** a consent registry for voice cloning gives it a clean "rejected" moment. The EU's AI-content marking duty took effect on August 2, 2026 ([DLA Piper](https://www.dlapiper.com/en/insights/publications/2026/08/the-eus-new-guidelines-on-ai-transparency)).
- **Why it lost:** few hackathon teams need dubbing this week, and the notes never verified per-minute pricing.
- **Demo wrinkle:** ETHGlobal bans AI voiceover in the demo video itself, which makes demoing AI dubbing awkward.

It is the best pick if the team already has creators or edtech customers lined up.

**4. Clip CPM Agent (27).** Content Rewards has already shown the business: brands pay a CPM, clippers earn a median of about $1.09 per 1,000 views, and the platform keeps 10% ([Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make)). Committing approval rules to HCS before launch fixes that platform's known dispute. It lost on verification: view counts need an off-chain oracle, so the chain only makes the oracle's claim auditable, not true. It also sits uncomfortably close to the posting economy that X just banned.

**5. Arbiter (26).** Arbiter is the strongest of the services sold to other agents. Agent commerce has an acknowledged evaluator problem ([Forkast](https://forkast.news/the-machine-as-buyer-virtuals-acp-and-the-evaluator-problem/)). ERC-8183 gives evaluators a native fee and a `reason` hash for evidence ([EIP-8183](https://eips.ethereum.org/EIPS/eip-8183)). And the "provider is also evaluator" collusion attack becomes a natural rejected action ([Ethereum Magicians](https://ethereum-magicians.org/t/erc-8183-agentic-commerce/27902)). It is also Tachi's best fit. It lost because no paying evidence exists, and because its revenue depends on other teams adopting escrow jobs that name Nexora as evaluator. ERC-8183 has only a Sepolia reference deployment ([qntx/erc8183](https://github.com/qntx/erc8183)).

Seven more ideas tie at 26: Proof-of-Presence, Design Studio, General Contractor, Books, KOL Escrow, Ship and Finder's Fee. Two of them deserve a note:
- **Ship** is the right choice if the team values the Figma/Vercel spirit over Hedera's scoring.
- **Books** has a ready customer base among Most Profitable entrants, but little to show in a demo.

## Nexora Proof, fully specified

### Customers

**Primary: builders of AI-built apps and pre-launch dApps** who want real users and an independent security check before they ship. This group includes indie founders on Lovable, Replit and similar tools, dApp teams before mainnet, and hackathon teams. Hackathon teams are the reachable buyers this week: they need feedback and evidence of usability before judging.

**Secondary: other teams' agents.** They can order a run over x402 or through an MCP tool, for example to have a paid endpoint exercised by real users. One kind of run is refused (see guardrails).

**The supply side: testers,** meaning anyone with a Hedera account (or an EVM address for Base payouts) who wants paid micro-work and a reputation for useful reports.

### The job, step by step

| Step | What the agent does | Footprint on chain |
|---|---|---|
| 1. Quote | The builder (web form) or the builder's agent (x402 or MCP) submits the app URL or contract ID, tasks, tester count and budget. The agent quotes a price per accepted report plus optional security review. | None yet |
| 2. Escrow | The builder pays the quoted maximum into the agent's account. The ledger records it as escrow (a liability), not revenue. | Inbound transfer from the builder's account on HashScan; HCS `ledger` line |
| 3. Commit rules | The agent writes test tasks and acceptance rules: interact with contract X after time T, required report fields, minimum quality score, one payout per human. It hashes them to HCS before recruiting, which removes the "rejected after the work was done" dispute. | HCS `jobs` message with the brief hash |
| 4. Recruit | The run appears on the Proof board, in the HOL Registry Broker listing and in the UCP manifest. Testers apply with an account ID. | None |
| 5. Screen | For each applicant, the agent buys a wallet-risk screen from another team's x402 service and runs Mirror Node checks: account age, funding source, clustering with other applicants. | Outbound x402 payment on HashScan; HCS `decisions` line per applicant |
| 6. Test | Accepted applicants run the scripted tasks plus exploratory testing and submit a structured report. | The tester's own interaction with the builder's app |
| 7. Verify | The agent confirms on the Mirror Node that the tester's account interacted with the product after the run started. An LLM grades the report against the committed rubric with structured output, and a similarity check flags duplicates and machine-written filler. Report text is treated as untrusted input. | HCS `decisions` line: accepted or rejected with a reason code |
| 8. Settle | Accepted reports trigger a payout from the agent's account under Agent Kit policies. Payouts above the cap become scheduled transfers that wait for a human co-signature. EVM testers are paid from the Bloxchain account on Base Sepolia. | Payout transfer on HashScan, or a pending schedule; Basescan link for EVM payouts |
| 9. Security pass | The agent buys a review of the app (exposed keys, open database endpoints, missing access controls) from a human reviewer (HBAR bounty) or another agent (x402). | Outbound payment on HashScan |
| 10. Deliver | A ranked report on bugs, UX themes and security findings is stored on HFS, with its hash on HCS. The builder gets a shareable "Proof" link that points at the HCS record. | HFS file ID; HCS hash |
| 11. Close | Unused escrow goes back to the original payer. The per-run P&L is posted, and the builder is invited to leave ERC-8004 feedback. | Refund transfer; HCS P&L line; ERC-8004 reputation entry |

### Pricing and unit economics

The prices below are proposals. Market anchors are cited where the notes have them; LLM cost is a team estimate to replace with metered numbers. Revenue is recognized only when a report is accepted. Tester and reviewer payments are counted as the agent's input costs. A second view separates gross billings from net revenue after pass-through, as the Mercor lesson requires.

**Per accepted report**

| Line | Amount (USD; settled in USDC or HBAR) | Rail | Anchor |
|---|---|---|---|
| Price to the builder | **$4.00** | Hedera, from escrow on acceptance | x402 value concentrates in $1–10 payments, 53.6% of value ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/)); per-outcome billing is now standard, e.g. Fin at $0.99 ([Stripe](https://stripe.com/customers/fin-ai)) |
| Tester payout | −$2.50 (62.5%) | Hedera | Mercor passes 60–70% of gross to contractors ([Sacra](https://sacra.com/c/mercor/)) |
| Wallet screening, about 2 applicants per accepted report at $0.05 | −$0.10 | Hedera, x402 to another agent | x402 payments average roughly $0.05–$0.30 ([Gokhan Turhan](https://gokhanturhan.com/journal/x402-economy-july-2026/); [x402 Inc.](https://note.com/x402inc/n/nfd6227f13b55?hl=en-US)) |
| LLM grading and de-duplication, about 1.5 reports graded per accepted report | −$0.08 | Off Hedera, mirrored to HCS | Team estimate |
| Network fees (payout, settlement, ledger lines) | −$0.01 | Hedera | HBAR transfers about $0.0001 and stablecoin transfers about $0.001 ([Hedera docs](https://docs.hedera.com/solutions/ai/x402)); HCS message fees not verified |
| **Gross margin** | **≈ $1.31 (33%)** | | Between Content Rewards' 10% fee ([Content Rewards](https://contentrewards.com/articles/how-much-do-clippers-make)) and AirHelp's 35% ([AirHelp](https://airhelp.com/en-int/price-list/)) |

**One example run:** the builder escrows for eight reports plus a security review ($47). Five reports are accepted and three are rejected.

| Line | Amount |
|---|---|
| Revenue: 5 accepted reports × $4.00 + security review $15.00 | **$35.00** |
| Testers: 5 × $2.50 | −$12.50 |
| Security reviewer (human or another agent) | −$10.00 |
| Screening: 10 applicants × $0.05 | −$0.50 |
| Grading: 8 reports × $0.05 | −$0.40 |
| Network fees | −$0.05 |
| **Margin** | **$11.55 (33%)** |
| Net revenue after pass-through (revenue minus testers and reviewer) | $12.50 |
| Unused escrow refunded to the builder (neither revenue nor cost) | $12.00 |

**Rejected submissions are absorbed.** Each one costs the agent only screening and grading, and the ledger shows that as cost with no matching revenue, the same way Fin absorbs inference on conversations it fails to resolve.

**Fixed costs** (hosting, model subscriptions) are posted to HCS monthly as an overhead line, so the P&L does not overstate margin.

**Adaptive rules** match Hedera's "adaptive agent" archetype:
- If a run's rejection rate passes a set threshold, the agent deepens screening and raises that run's price for new testers.
- If runway falls below a set number of days of fixed costs, it raises prices and stops accepting new runs.
- At a hard floor, it posts a shutdown notice to HCS and refunds all open escrow.

### What the agent pays for from its Hedera account

| Input | Paid to | How | Visible on HashScan |
|---|---|---|---|
| Tester payouts | Accepted testers (distinct humans) | HTS USDC (testnet `0.0.429274`, mainnet `0.0.456858`) or HBAR transfers ([x402 defaults](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/src/defaultAssets.ts)) | Yes |
| Wallet screening | Another team's x402 risk service, for example [Preflight](https://github.com/Panmoni/preflight), built at this event | x402 `exact` scheme through Blocky402 ([Blocky402](https://api.testnet.blocky402.com/supported)) | Yes |
| Security review | A human reviewer or another agent | HBAR bounty or x402 | Yes |
| Ledger, rules and decision log | Hedera network | HCS topics `jobs`, `ledger`, `decisions` | Yes (topic messages) |
| Report storage | Hedera network | HFS file create and append | Yes |
| Escalations | Hedera network | Scheduled transactions | Yes |
| Discovery | HOL Registry Broker | Credits bought in HBAR or via x402 ([HOL](https://hol.org/blog/registry-broker-alpha)) | Yes |
| Inference and hosting | Model provider, cloud | Card or off-Hedera crypto, mirrored to HCS with a receipt hash | Mirrored only |

### Engagement loops

**The builder loop** is run, fix, re-test. Each re-run is a cheaper "regression run" that reuses the trusted testers. The Proof link gives builders something to show users, investors or judges, and every link points back to Nexora.

**The tester loop** is apply, test, get paid within minutes, and climb a reputation tier. That reputation is anchored on HCS, and the top tiers get first access to better-paid runs and a bonus for bugs the builder confirms.

**The agent loop** has two directions. Other agents buy runs through x402 or an MCP tool, and Nexora buys screening and reviews from other agents. That creates a real cross-team supply chain in which each side pays for something it actually uses. It is not reciprocal payment for its own sake.

**The public board** is the shared surface. Live runs, payouts and rejection reasons stream from HCS, so testers see where the work is and builders see the system working.

### Allowed and rejected moments on Hedera and Bloxchain

| Moment | Where it's enforced | Allowed | Rejected or held | Evidence |
|---|---|---|---|---|
| Intake | Hedera: code, logged to HCS | Tasks that use the builder's product | Tasks that require testers to pay the builder's own agent or endpoint (circular revenue), or that pay for posting, reviews or votes | HCS decision with reason code |
| Applicant screening | Hedera: Mirror Node plus a paid screen | The wallet passes the screen and its funding history is independent | The wallet was funded by the same parent as other applicants, was created after the run opened, or was flagged by the screen | x402 receipt plus an HCS reason code |
| Tester payout | Hedera: Agent Kit v4 policies ([Hedera](https://hedera.com/blog/hedera-agent-kit-v4-policies-modular-packages-and-plugin-updates.md)) | Accepted report, payee equals applicant, amount within the per-tester cap | Duplicate or machine-written report, no matching on-chain interaction, payee differs from applicant, over cap | Transfer on HashScan, or an HCS rejection |
| Escalation | Hedera: scheduled transaction from a threshold-key treasury ([Agent Kit](https://github.com/hashgraph/hedera-agent-kit-js)) | Payouts and vendor fees within the hot-wallet float | Anything above the cap becomes a scheduled transfer that waits for the human's signature | Pending schedule on HashScan |
| EVM payout | Base Sepolia: Bloxchain guard | The agent signs a transfer of whitelisted mock USDC; the settlement service broadcasts it; COMPLETED | A prompt-injected report steers the agent into signing a transfer of another token: `TargetNotWhitelisted`. The agent tries to widen its own role: `NoPermission` ([Bloxchain](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)) | Basescan links, with the rejection mined (sent with explicit gas) |
| Review before settle | Base Sepolia: Bloxchain time lock | The owner meta-approves a held request | The agent's time-locked refund or vendor request sits PENDING, and the owner cancels it: CANCELLED ([Bloxchain](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/guard-controller.md)) | Basescan links |
| Close | Hedera: code | Refund of unused escrow to the original payer | A refund to any other address | HashScan plus HCS |

**The Bloxchain role map** follows the protocol's own agent guidance ([Bloxchain](https://docs.bloxchain.app/guides/agent-assisted-requests.md)):
- **Owner:** the budget owner. In the demo this is a Nexora operator key standing in for EVM-side sponsors, and the README says so.
- **Broadcaster:** Nexora's settlement service.
- **Recovery:** a cold key.
- **`PAYOUT_AGENT`:** a custom role for the agent key. It may sign request-and-approve meta-transactions only for `transfer` on the whitelisted token, and may only file time-locked requests for anything sensitive.

The agent never holds Owner or Broadcaster. One limit must be stated plainly: Bloxchain's guard checks only the target contract and function selector, never amounts or recipients. The per-payout cap therefore lives in the settlement service as a mitigation, not as an on-chain guarantee.

**The testnet design has a weak joint, and the README should name it.** The Base budget is mock USDC with no bridge to Hedera. The Hedera prize's revenue and costs are the HashScan flows. Each Bloxchain outcome is posted to the same HCS topic so one audit log covers both chains.

### Architecture

```
 Builders (web form)          Other teams' agents (x402 / MCP)
          \                          /
           Order API + Proof board ------------> HCS: jobs | ledger | decisions
                     |
             Agent core (LLM proposes: tasks, grades, routing)
                     |
             Policy engine (Agent Kit v4 policies: code decides)
               /                    |                      \
   Verifier                 Settlement: Hedera         Settlement: Base Sepolia
   - Mirror Node checks     - USDC/HBAR payouts        - Bloxchain BasicAccount
   - x402 screen (3rd party)- scheduled co-sign >cap   - agent signs, service broadcasts,
   - LLM grading, dedupe    - refunds, profit sweep      owner approves or cancels
                     |
   Delivery: report on HFS + hash on HCS; Proof link; ERC-8004 feedback
   Identity and discovery: HCS-14 UAID, ERC-8004 (Hedera testnet),
   HOL Registry Broker, /.well-known/ucp, Blocky402 bazaar
```

| Component | Role | Services used |
|---|---|---|
| Order API and Proof board | Quotes, escrow intake, run board, applications | `@x402/hedera` with Blocky402 on testnet and mainnet ([x402 README](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/README.md); [Blocky402 mainnet](https://api.blocky402.com/supported)); memo-tagged HBAR payments for wallet users; an MCP tool for agents |
| Agent core | Writes tasks, grades reports, decides routing | LLM with structured output; cost mirrored to HCS |
| Policy engine | Allows or rejects every payout and purchase | Agent Kit v4 policies; `HcsAuditTrailHook` for automatic HCS logging ([Agent Kit](https://github.com/hashgraph/hedera-agent-kit-js)) |
| Verifier | Proves usage, screens wallets | Mirror Node; an x402 purchase from a third-party screen |
| Hedera settlement | Payouts, refunds, escalations, profit sweeps | HTS USDC and HBAR transfers; Scheduled Transactions; a threshold-key treasury |
| EVM settlement | Base-side budgets and payouts | Bloxchain `@bloxchain/sdk` 2.0.2 and contracts 2.0.0 at official addresses on Base Sepolia ([official addresses](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json)) |
| Ledger | Per-run P&L, decisions, committed rules | HCS topics, plus a reconciler that rebuilds the P&L from the Mirror Node |
| Delivery | Report and Proof link | HFS file plus HCS hash; optional HTS NFT badge |
| Identity and discovery | Lets humans and agents find and verify Nexora | HCS-14 UAID, generated locally ([HOL](https://hol.org/blog/hcs-14-universal-agent-ids)); ERC-8004 Identity and Reputation registries on Hedera testnet ([erc-8004-contracts](https://github.com/erc-8004/erc-8004-contracts)); HOL Registry Broker; a UCP manifest at `/.well-known/ucp` ([Google](https://developers.google.com/merchant/ucp/guides/business-profile)) |

Build complexity, for information only: this is one of the heavier builds on the list. It has a two-sided UI, a verifier, x402 in both directions, an HCS ledger with a reconciler, and a governed account on a second chain.

### A 3:40 demo storyline

ETHGlobal requires 2–4 minutes, a real human voice and no AI voiceover ([ETHGlobal](https://ethglobal.com/events/agenticmarkets)). Bloxchain needs one allowed and one rejected action enforced on-chain within the same 2–4 minutes.

| Time | Scene | Proof on screen |
|---|---|---|
| 0:00–0:20 | The problem: AI-built apps ship untested and leaky (24,664 of 34,545 Supabase-backed projects open without auth). Nexora Proof sells real testers plus a security check, and pays its own way. | Nexora's account page on HashScan |
| 0:20–0:55 | An outside team orders a five-tester run on the web form, and another team's agent orders one over x402 from a terminal | Two inbound payments from distinct non-builder accounts; the HCS message with the rules hash |
| 0:55–1:45 | Testers apply. The agent pays another team's x402 screen. One tester is accepted and paid within seconds. One wallet is rejected for sharing a funding parent with three others. One duplicate report is rejected. | Outbound screen payment; payout transfer; HCS rejection reason codes |
| 1:45–2:30 | Bloxchain. An EVM tester is paid from the governed account. A report containing a prompt injection makes the agent (in clearly labelled red-team mode) sign a transfer of another token, and it reverts. A large vendor request sits PENDING until the owner cancels it. | Basescan: COMPLETED, `TargetNotWhitelisted`, PENDING then CANCELLED |
| 2:30–3:00 | Delivery: the security reviewer is paid, the report lands on HFS, the Proof link opens, and unused escrow is refunded automatically | Reviewer payment, HFS file ID, refund transfer |
| 3:00–3:40 | The books: a P&L page built from HCS, with revenue by distinct payer, costs by category, margin, money saved by rejections, runway and the adaptive price rule. Also shown: one mainnet run, the HCS-14 UAID, the ERC-8004 entry and the UCP manifest. | HashScan topic and account links |

### Risks to prize qualification, and how to address them

| Risk | Why it threatens qualification | How to address it |
|---|---|---|
| No outside builder pays | Most Profitable requires payment for work from non-builders; the earlier report flagged this as the one requirement the team cannot produce alone | Price low, ship a one-line x402 and MCP order path, pitch runs as preparation for the Usability criterion, and ask mentors and Hedera devrel to order runs from their own wallets |
| Payers or testers trace back to team funds | HashScan shows who created and funded every account | Never fund a payer or tester. Exclude accounts clustered with team wallets. Publish a provenance table with payer, project, HashScan link and the message where the run was requested. |
| The ledger looks circular | Judges know the x402 and Virtuals wash patterns | The intake rule refuses runs where testers would pay the builder; no reciprocal swaps; publish counts of distinct payers and payees; show gross and net separately |
| "Inputs" read narrowly as inference, data and compute | Tester payouts might be dismissed as pass-through | Buy wallet screening (data) and a security review (an agent service) on Hedera; mirror inference costs with receipt hashes |
| Books do not reconcile | "Healthiest books" means numbers a judge can check | Every HCS line carries a transaction ID; a reconciler script rebuilds the P&L from the Mirror Node; the README's economic model matches it |
| The agent looks topped up | The track wants an agent that keeps running without top-ups | One labelled seed transfer as starting capital, no later top-ups, visible runway, adaptive pricing and a graceful shutdown |
| Testnet payouts are worthless to testers | Low participation means thin revenue and an empty demo | Run at least one small mainnet campaign via Blocky402, which also earns the mainnet extra point |
| ParticleCS paperwork or network rules missed | The prize needs the latest SDK, official addresses, a supported network, mined allowed and rejected actions, a root `FEEDBACK.md`, the feedback form, and a note in the write-up | Pin `@bloxchain/sdk` 2.0.2 and contracts 2.0.0; use Base Sepolia; send the rejected call with explicit gas so it is mined; keep a checklist |
| Overclaiming Bloxchain's guard | First-time sponsors are likely to reward honesty about what the guard checks | Say plainly that amount caps live in the settlement service |
| ETHGlobal rule breaches | AI attribution, commit history and a real-voice video are eligibility rules | `AI_USAGE.md`, frequent commits, human narration; product output is shown, not used as narration |
| Paying people raises legal questions | Rules on cash rewards were not researched | Store wallet IDs only, no personal data on HCS; frame payments as paid testing work |

### Why Proof should beat the field

**Most Profitable has no precedent.** We found no earlier Hedera prize judged on profit, so judges will most likely score the literal requirements and then the quality of the books. Most visible entrants sell x402 data, risk or review endpoints, the category where real sellers earn hundreds of dollars a month.

**Proof's books look different:**
- Many distinct outside payers on one side, and many distinct people and agents paid on the other.
- Refunds, rejected payouts and absorbed retries, all recorded.
- A per-run P&L reconciled against the Mirror Node.

That is the opposite of the inflated-volume pattern judges have learned to distrust.

**It uses the architecture past Hedera winners share.** The LLM proposes, deterministic code decides, and Hedera records:
- Contragent hashed structured decisions to HCS ([ETHGlobal](https://ethglobal.com/showcase/contragent-8x0c9)).
- Ognef returned allow, confirm or deny with reason codes ([ETHGlobal](https://ethglobal.com/showcase/ognef-dqsm0)).
- Inklink verified settlement instead of trusting initiation ([ETHGlobal](https://ethglobal.com/showcase/inklink-9pqtk)).

**It tells a concrete, everyday story,** as Inklink's print shop and Vision Pay's coffee did ([ETHGlobal](https://ethglobal.com/showcase/vision-pay-s1t91)).

**It uses many native services as part of its core:** HCS, HTS, HFS, Scheduled Transactions, threshold keys, x402, HCS-14 and ERC-8004. Hedera's Apex placers stood out the same way ([Hedera](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-apex-hackathon.md)).

**It collects extra points that others leave unused.** The earlier scan found no past winner or visible repo using HCS-14 or UCP.

**It earns goodwill from rival teams.** Its product improves their apps, so every outside team that buys a run is both revenue and a witness.

## Conclusion

The wide scan changed the question. For a profitable Hedera agent, payment plumbing is no longer scarce: x402, Blocky402 and HCS are ready. What is scarce is legitimacy on both sides of the ledger: revenue a judge believes came from outsiders, and costs a judge can see were paid to real third parties. The jobs where both occur naturally are those in which an agent buys verified work from people and other agents and resells it as a finished outcome. That is why Proof, the Bounty Broker and Localize cluster at the top while better-known categories, such as site builders, data APIs and claims agents, fall back.

The second shift is that, under a "healthiest books" criterion, honesty becomes a feature. Refunds of unused escrow, rejected payouts with reason codes, retries the agent absorbed, gross billings separated from net revenue, and a guard described exactly as far as it reaches all read as strength, not weakness. Proof also compounds. Its tester crowd, verifier and ledger are the same assets that verified-action campaigns, paid localization review or a fix-it-for-you Ship service would need later. That gives Nexora a path from one hackathon agent to a family of agents that share one public set of books.
