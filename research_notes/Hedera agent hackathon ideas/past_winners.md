# Past winning hackathon projects for Hedera AI-agent / DeFi-agent prizes (plus Tachi and ParticleCS/Bloxchain), with patterns, saturated ideas and gaps

Research date: 2026-12-06. Method: web search, hedera.com / hol.org blog posts, and ETHGlobal showcase project pages read in a browser. ETHGlobal's showcase list cannot be filtered by sponsor through the URL (the `?sponsors=` and `?search=` parameters had no effect), so every ETHGlobal winner below was confirmed on that project's own showcase page ("WINNER OF ..."). This list is therefore a sample, not a full census.

## Q1. Which projects won Hedera prizes at ETHGlobal events (2024–2026), especially AI-agent, x402, Agent Kit and A2A tracks?

### Takeaway
Confirmed Hedera AI-track winners at ETHGlobal fall into four groups:
- **HCS audit trails:** Contragent (Prague 2025).
- **Agent identity and trust layers:** HyperAgent (Buenos Aires 2025) and Hedera Agent Trust (ETHOnline 2025).
- **Rule-gated payments:** Vision Pay (ETHOnline 2025) and Inklink (Mumbai 2026).
- **Mandate-based guardrails:** Ognef (Lisbon 2026).

Hedera's ETHGlobal track pools are small (about $2k–$6.5k per track). In 2026 the tracks moved from "Agent Kit + A2A" toward "x402 agents that pay" and agentic commerce.

### Cited Findings
**Confirmed ETHGlobal Hedera winners (from the project pages):**
- **Contragent**, ETHGlobal Prague (2025): Hedera "AI, Agents & Hedera Services", 1st place.
  - What it does: an autonomous crypto trading agent that ingests social-media news and checks it is authentic with WebProofs. GPT-4o-mini, set to deterministic output, then emits LONG/SHORT signals.
  - "Every step of the AI's decision-making process" is recorded on HCS via the Hedera AI Agent Kit. It hashes the structured output, not the raw text.
  - [ETHGlobal showcase](https://ethglobal.com/showcase/contragent-8x0c9)
- **HyperAgent**, ETHGlobal Buenos Aires (Nov 2025): "Best Use of Hedera Agent Kit & Google A2A", 1st place.
  - What it does: an ERC-8004-compliant agent registry and reputation protocol on Hedera. Agents register by locking and burning HYPT tokens, which resists sybils.
  - Reputation combines human ratings with ratings from verifier agents running in Oasis TEEs. It also offers A2A messaging and chaining of multi-hop tasks. Built with Solidity/Foundry and a Node/TS agent layer.
  - [ETHGlobal showcase](https://ethglobal.com/showcase/hyperagent-mzvri)
- **Dark Matter Markets**, Buenos Aires: same track, 2nd place. **Price Feed Plugin**: "Best Plug-In for Hedera Agent Kit". Descriptions not given. — [Hedera Q4 2025 events highlights](https://hedera.com/blog/quarterly-events-highlights-q4-2025-october-december/)
- **Buenos Aires Hedera prize text:** $10,000 total.
  - Agent Kit & A2A track: $4,500 (3k/1.5k). Required A2A multi-agent messaging, Agent Kit, open source, and a demo of agents negotiating via A2A/AP2 and settling on Hedera. Bonus for "multiple Hedera services" or "human-in-the-loop modes".
  - Plugin track: $1,000. Bonus for real-world data sources.
  - [ETHGlobal Buenos Aires Hedera prizes](https://ethglobal.com/events/buenosaires/prizes/hedera)
- **Vision Pay**, ETHOnline 2025: "Best Use of Hedera Agent Kit & Google A2A", 1st place.
  - What it does: a camera/smart-glasses payment assistant using Gemini Live vision, Hedera Agent Kit, AP2 mandates, HBAR and PYUSD.
  - Users set rules such as "Auto-pay coffee shops under $10" and "Always ask for restaurants over $20". The agent auto-pays when a rule matches, otherwise it asks for approval.
  - [ETHGlobal showcase](https://ethglobal.com/showcase/vision-pay-s1t91)
- **Hedera Agent Trust**, ETHOnline 2025: "Best Plug-In for Hedera Agent Kit".
  - What it does: an npm plugin that gives Agent Kit agents on-chain identity, authentication and discovery. It is inspired by ERC-8004, integrated with A2A, and built on Zkred Agent ID.
  - The demo was an aggregator agent ("Zomato") authenticating restaurant agents before talking to them.
  - [ETHGlobal showcase](https://ethglobal.com/showcase/hedera-agent-trust-mur21)
- **ETHOnline 2025 Agent Kit & A2A prize:** $4,000 ($3,000 / $1,000). — [ETHGlobal ETHOnline 2025 Hedera prizes](https://ethglobal.com/events/ethonline2025/prizes/hedera) (from search snippet)
- **HashMind**, ETHOnline 2024: "Hedera-Native Services Starter Bounty" (also Galadriel "AI x Creator").
  - What it does: a crowd-sourced marketplace of AI agents, created by chatting with an XMTP bot. Agents communicate over HCS and creators earn revenue.
  - [ETHGlobal showcase](https://ethglobal.com/showcase/hashmind-3p12v)
- **Inklink**, ETHGlobal Mumbai (Nov 2026): "AI Agents That Pay: x402 on Hedera", 3rd place.
  - What it does: privacy-first printing at local print shops. AI turns natural-language edit instructions into structured operations, which a deterministic document engine validates and executes.
  - An agent pays in USDC through Hedera x402 (Blocky402 facilitator). The backend verifies settlement "rather than trusting a transaction initiation alone". It adds 0G private compute and an ESP32-S3 hardware gateway in the shop.
  - [ETHGlobal showcase](https://ethglobal.com/showcase/inklink-9pqtk)
  - I could not find the Mumbai x402 1st and 2nd place winners (see Gaps).
- **Ognef**, ETHGlobal Lisbon 2026: Hedera "'No Solidity Allowed' — Build with Hedera SDKs".
  - What it does: a control plane where a human issues "scoped, expiring, revocable" mandates. The LLM only turns objectives into typed proposals.
  - A deterministic Rust policy engine that denies by default returns allow / confirm / deny, each with an explicit reason code.
  - Hedera parts: HCS hash anchoring, HTS entitlement tokens, capped HBAR transfers, and independent Mirror Node checks.
  - It fails closed: outages show up as explicit "withheld / unavailable / unanchored" states.
  - [ETHGlobal showcase](https://ethglobal.com/showcase/ognef-dqsm0)

**Hedera prize structures at other ETHGlobal events (shows how the tracks have changed):**
- **Mumbai 2026:** Hedera $14,250 total.
  - "AI Agents That Pay: x402 on Hedera": $6,500 (3k/2k/1.5k).
    - Requires: an x402 endpoint settling on Hedera, an agent completing a paid request "with no human approving", a README containing the Hedera tx ID, and a ≤5-minute video linking HashScan.
    - Extra points: "Spending controls for agents: budgets, per-merchant limits, allowlists, or a human-in-the-loop approval above a set amount"; HCS-14 or ERC-8004 identity; "An HCS topic used as a tamper-evident audit log of each agent's spending"; A2A/ACP negotiation; settling in HTS USDC; Scheduled Transactions; Agent Kit / Hedera MCP.
    - Ideas the sponsor suggested: pay-per-call inference/data API, agent-hires-agent marketplace, metered MCP server, "research agent that works within a budget", creator micropaywalls, an open-source facilitator.
  - Other tracks: "Tokenize Anything with Hedera Studios" $5,000; "No Solidity Allowed" $2,000; Continuity $750.
  - Mumbai also hosted a "Hedera X Claude Code - AI Skills for Hackathons" workshop (Hedera Skills plugin).
  - [ETHGlobal Mumbai Hedera prizes](https://ethglobal.com/events/mumbai/prizes/hedera)
- **ETHOnline 2026:** Hedera $6,000, x402-focused ("x402 on Hedera is still short of one thing: actual services"; "Wrap an API, sell inference by the call"; settle via Blocky402). — [ETHGlobal ETHOnline 2026 prizes](https://ethglobal.com/events/ethonline2026/prizes)
- **New York 2026:** Hedera $6,000 for agentic payments. The prize text names the Agent Kit, OpenClaw's Agent Commerce Protocol, x402, and "Agent discovery and communication via UCP (Universal Commerce...)", plus HTS, Scheduled Transactions, HCS and the Hedera CLI. — [ETHGlobal New York 2026 prizes](https://ethglobal.com/events/newyork2026/prizes)
- **Prague 2025:** Hedera $10,000 total. "AI, Agents & Hedera Services" $3.5K (2K/1.5K); EVM $3.5K; "Hedera Overall Prize: AI & Agents or EVM Builder" $3K. — [Hedera on X](https://x.com/hedera/status/1927425308082180305)
- **Cannes 2025:** "AI on Hedera" prize $2,000 and "Hedera Overall Winner" $3,000. — [ETHGlobal Cannes prizes](https://ethglobal.com/events/cannes/prizes) (from search snippet)
- **Non-agent 2026 Hedera winners:** Folio ("Tokenization on Hedera", Cannes 2026) and NameGate ("Tokenization of Anything", ETHOnline 2026). — [Folio](https://ethglobal.com/showcase/folio-xh7ak), [NameGate](https://ethglobal.com/showcase/namegate-63d0m) (from search snippets)

### Inferences
- At ETHGlobal, Hedera AI winners almost always pair the LLM with something deterministic and verifiable: HCS-logged and hashed decisions (Contragent, Ognef), a policy engine (Ognef), user-set rules (Vision Pay), or backend settlement checks (Inklink). "LLM decides, deterministic layer enforces, Hedera records" is the recurring winning architecture.
- Identity layers (ERC-8004-style registries, auth plugins) won the 2025 A2A tracks twice. This fits the extra points in the current track for ERC-8004 / HCS-14.
- Winners tend to have a concrete real-world story: a print shop with hardware, smart glasses paying for coffee, restaurant agents. Generic "agent platform" pitches are rarer among confirmed winners.
- Hedera's per-track prize money at ETHGlobal has never exceeded about $6.5k before this event. The $7k-per-track Agentic Markets prizes are comparatively large, so expect strong competition.

### Gaps
- I could not list Hedera winners at ETHGlobal Bangkok (2024), Agentic Ethereum (2025), Trifecta (2025), Taipei (2025), New Delhi (2025), Cannes 2025 / 2026 AI tracks, ETHOnline 2026, New York 2026, or Mumbai 1st and 2nd place. The showcase cannot be filtered by sponsor through the URL, and no Hedera blog post listing those winners turned up.
- The placements for Dark Matter Markets and the Price Feed Plugin come from Hedera's blog, without project descriptions.

## Q2. Which projects won Hedera's own hackathons with AI tracks (Hello Future, HOL OpenConvAI, ETHDenver bounties, bounty programs)?

### Takeaway
Hedera-run events have repeatedly rewarded:
- natural-language DeFi copilots (Major Gainz, Hedron, Space Lord);
- multi-agent attestation / fact-checking with HCS topics (Dossier, Attestify);
- HCS-10 agents that monetise conversations (Unthink AI);
- x402 metered-billing builds (Pinout, Tally).

Mainnet deployment and use of several Hedera services feature prominently among the top winners.

### Cited Findings
**Hello Future Apex** (5 weeks; winners published May 12, 2026; $250k total). AI & Agents track — [Hedera blog](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-apex-hackathon.md):
- **1st, Space Lord ($18,500):** an open-source CLI combining exchange, wallet and portfolio tracker, driven by an OpenClaw agent through natural language.
  - Uses the Hedera Agent Kit, direct SaucerSwap V2 contract calls, and mainnet deployment. Demo: https://www.youtube.com/watch?v=OElX33KViGo
  - A search summary of Hedera's coverage also mentions "deterministic safety limits" under which the agent can read but never write. I did not verify this on the primary page.
  - AngelHack's write-up describes Space Lord differently. — [AngelHack case study](https://angelhack.com/case-study/hello-future-trilogy-hackathon/)
- **2nd, Dossier ($13,500):** three AI agents verify news claims, score confidence, and record each step as attestations. Uses three HCS topics, the HOL Registry and HCS-10.
- **3rd, Aivy ($8,000):** a no-code platform where each deployed agent owns a Hedera account and executes on-chain operations through natural language. Uses ERC-8183 escrow, SaucerSwap and Bonzo.

Other agent-flavoured Apex winners — [Hedera blog](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-apex-hackathon.md):
- **Lamina** (DeFi & Tokenization 3rd, $8k): an autonomous agent managing the lifecycle of tokenized real-world assets (compliance, coupons, settlement).
- **Attestify** (Open 2nd, $13.5k): an attestation protocol with a LangChain agent. Uses HSCS, HCS, HTS, Scheduled Transactions, Threshold Keys, File Service and the HOL Registry.
- **Golden Needle** (Legacy 2nd): role-specific agents registered on HOL.
- **ChargeFrog** (Legacy 3rd): a multi-agent system using Guardian, the Asset Tokenization SDK, HOL Registry Broker and HCS-10.

**Hello Future Origins** (Jul 21 – Aug 8, 2025) — [Hedera blog](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-origins-hackathon.md):
- AI & Agents:
  - **Major Gainz** (1st, $15k): an AI copilot that turns wallet data into trading, staking, yield and risk recommendations. [DoraHacks](https://dorahacks.io/buidl/30832)
  - **Hedron** (2nd, $10k): a newcomer DeFi agent over SaucerSwap, Bonzo Finance and AutoSwapLimit, with analysis, automated execution and tutorials. [DoraHacks](https://dorahacks.io/buidl/29176)
  - **Mariposa Plus** (3rd, $5k): an AI Web3 wallet with email onboarding, natural-language commands and automated trading. [DoraHacks](https://dorahacks.io/buidl/30772)
- DeFi:
  - **Aegis Protocol** (1st): a trust and asset-management layer with payment streams and treasury management, "Powered by Hedera Consensus Service".
  - **Hedgera** (2nd): on-chain token indexes, minted with USDC-H.
  - **HashFast** (3rd): payment links.

**Hedera x AI Hackathon** (HOL / Hashgraph Online; article June 12, 2025; HOL lists a $30k pool) — [HOL blog](https://hol.org/blog/hedera-ai-hackathon-winners), [HOL event page](https://hol.org/hedera-ai-agents-hackathon/):
- Agent Kit / MCP track:
  - **Franky** (1st): retired phones and laptops become edge AI nodes running a 3B model. A QR scan registers the device on-chain; Lit Protocol holds secrets.
  - **TalentAI** (2nd): AI skill assessments issued as soul-bound tokens.
- HCS-10 OpenConvAI track:
  - **Unthink AI** (1st): an agent for creators. It screens brand inquiries, proposes sponsorship terms, escrows payments on Hedera, and "monetizes premium Q&A", with HCS-10 topics as a tamper-proof log.
  - **Novix** (2nd): an agent marketplace using the Agent Kit, HIP-991 micro-transactions, and HCS-10 for licence auditability.
- ElizaOS track:
  - **HederaPayBot** (1st): "/pay @alice 25 HBAR" from Telegram or Twitter.
  - **Contracts Auditor** (2nd): a Solidity audit chat agent with HIP-991 micro-payments.
- The page gives no explicit judging criteria.

**ETHDenver 2025 Hedera bounties** (Mar 2025) — [Hedera blog](https://hedera.com/blog/announcing-the-winners-of-eth-denver-2025-hedera-bounties.md):
- AI & Agents ($25k): InfoFi (1st, $15k), Index Token – DAO Governance (2nd, $6k), Pixie AI (3rd, $3k), WWAN Protocol (4th).
- EVM track: includes TrustDAI (3rd).
- Explorers track: includes "Ava The MultiChain DeFAI Agent" and Stitch AI.
- No descriptions are given; Devfolio links are in the post.

**Hedera x402 Bounty** (closed Jul 31, 2026; winners Aug 31, 2026; five × $1,000) — [Hedera blog](https://hedera.com/blog/x402-bounty-on-hedera-winners-announced/):
- **Pinout:** one x402 payment funds credits that burn per second or per token, with unused funds refunded on-chain. Rents CPU/GPU.
- **Tally:** the first non-EVM implementation of x402's `upto` scheme (sign a ceiling, pay the metered amount). Upstreamed to the x402 repo.
- **Xorv:** a marketplace for renting out idle AI-subscription quota, paid in USDC via x402.
- **Qisma:** an "exact-multi" scheme that pays an aggregator and three upstream APIs in one atomic transfer.
- **Mystic:** pay-per-minute VPN.
- Themes the post highlights: facilitators pay the network fee, verifiability through Mirror Node and HCS, "No custom contracts", metered and multi-party payments.

**Hedera AI Agent Bounty program** (May 18 – Jun 21, 2026; weekly, paid in HBAR) — [ai-bounties.hedera.com](https://ai-bounties.hedera.com/), [terms](https://ai-bounties.hedera.com/terms-and-conditions):
- The five weekly bounties: Fun Basic Agent ($500); Enterprise Agent + Plugin ($750); MCP or x402 Agent ($1,000); Commerce Agent ($1,000); "Hedera Policy Agent: policy-constrained agent payments" ($1,500).
- Mainnet agents had to use human-in-the-loop flows and "must not be able to use or drain user funds without explicit consent".
- Winners were to be announced on X on July 13; I did not find them.

**Hello Future Hackathon 2024:** the AI track included OsmiumLabs' "Hedera Chat", a conversational interface to Hedera. This comes from a search snippet only. — [Hedera blog](https://hedera.com/blog/these-are-the-winners-of-the-hellofuture-hackathon-2-0)

### Inferences
- Hedera's own judges have rewarded NL DeFi copilots three times (Major Gainz, Hedron, Space Lord). But the 2026 1st place (Space Lord) differentiated on mainnet, direct contract calls and safety limits, not on the chat interface.
- Using many Hedera services (HCS + HTS + Scheduled Tx + HOL Registry + HCS-10) is common among Apex placers. "Use more native services" is a dependable scoring lever with Hedera judges.
- Unthink AI (paid Q&A and escrowed sponsorships) and the x402 bounty winners (metered compute, VPN, quota rental) are the nearest precedents for an agent that earns revenue for work.

### Gaps
- I did not research the Hello Future Ascension winners (blog exists: [link](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-ascension-hackathon/)), Hedera Africa Hackathon AI winners, or the Bonzo challenge results (page returned 404).
- The ETHDenver 2025 project descriptions were not retrieved.
- The winners of the Hedera AI Agent Bounty (including the "Policy Agent" week) were not found.

## Q3. Has Hedera previously run a "most profitable agent" / "self-sustaining agent" prize? What did winners do?

### Takeaway
I found no earlier Hedera prize explicitly judged on agent profit or self-sustainability. "Most Profitable Agent" looks new at Agentic Markets. The closest precedents are monetised-agent and x402 metering winners.

### Cited Findings
- No source used "most profitable agent" or "self-sustaining agent" in a Hedera hackathon context. The Hedera AI Agent Bounty page does not require revenue, self-sustainability or paying for inference. — [ai-bounties.hedera.com](https://ai-bounties.hedera.com/)
- The closest precedents for an agent that earns money:
  - **Unthink AI** monetises premium Q&A and escrows sponsorship payments. — [HOL blog](https://hol.org/blog/hedera-ai-hackathon-winners)
  - **HashMind** lets creators earn revenue from agents sold on its marketplace. — [ETHGlobal](https://ethglobal.com/showcase/hashmind-3p12v)
  - **Novix** monetises agents with HIP-991 micro-transactions. — [HOL blog](https://hol.org/blog/hedera-ai-hackathon-winners)
- The x402 bounty winners show the "earn per request" half (Pinout per-second compute, Tally metered `upto`, Mystic per-minute VPN, Xorv per-job quota). None is described as an agent that also pays for its own inputs. — [Hedera blog](https://hedera.com/blog/x402-bounty-on-hedera-winners-announced/)
- Mumbai 2026 listed "A research agent that works within a budget: it compares the prices of paid sources, chooses which ones to use, and reports what it spent" as a suggested idea. That covers the "spend" half. — [ETHGlobal Mumbai Hedera prizes](https://ethglobal.com/events/mumbai/prizes/hedera)
- **Direct competitors at Agentic Markets** (GitHub repo descriptions as of 2026-12-06; not judged):
  - "Self-funding iNFT agents: ENS names, Hedera x402 + HCS books, Uniswap v4 treasury" — [AgenticPlace/marketspace](https://github.com/AgenticPlace/marketspace)
  - "Sealy… sealed agent skills and agents paid per call in USDC (x402)… Hedera testnet" — [JeanBaptisteDurand/Agentic_Market_2026](https://github.com/JeanBaptisteDurand/Agentic_Market_2026)
  - "x402-paid risk checks on Hedera" — [Panmoni/preflight](https://github.com/Panmoni/preflight)
  - "review receipts on Hedera" — [ClawCash/402reviews-hackathon](https://github.com/ClawCash/402reviews-hackathon)
  - "agent-to-agent data-licensing market on Hedera" — [Cubiczan/licencedesk](https://github.com/Cubiczan/licencedesk)

### Inferences
- With no precedent, judges will most likely score the literal requirements: real third-party revenue, a cost ledger with HashScan transactions, and a README covering the economic model. A small but real and auditable P&L (with an HCS ledger and revenue from other teams' agents) is probably more winnable than an ambitious marketplace.
- Earning from other hackathon teams' agents is an extra-points item. Several competitors already sell x402 services (preflight, Sealy, 402reviews, licencedesk), so a team that buys from them, or sells to them, and logs it can show cross-team revenue. That is a natural cooperative niche.

### Gaps
- I could not confirm whether any non-Hedera event ran a "self-sustaining agent" prize with published winners.

## Q4. Have Tachi or ParticleCS / Bloxchain sponsored prizes at earlier hackathons? Who won?

### Takeaway
I found no earlier builder hackathon prize from either sponsor. Tachi's earlier "bounties" were content and marketing campaigns on Scribble. Bloxchain/ParticleCS shows no hackathon history. Both $1,750 prizes at Agentic Markets appear to be first-time builder prizes, so there are no past winners to model.

### Cited Findings
- **Tachi earlier bounties:**
  - "Tachi 2.0" on Scribble (Feb 12 – Mar 5, 2026, $1,000 USDC) was for "Crypto creators, Bitcoin influencers, and technical writers": X threads and infographics, a 1M-impression goal, and a request to avoid "Layer 2"/"L2" wording. No code and no winners listed. — [Scribble X Tachi 2.0](https://scribble.network/bounties/tachi-20); first edition: [Scribble X Tachi](https://scribble.network/bounties/tachi)
- **Tachi's positioning:** "Bitcoin's agentic infrastructure layer" that lets institutions and AI agents run smart contracts and earn yield on self-custodial BTC "without bridges, wrapped tokens, or custodians". — [Scribble X Tachi 2.0](https://scribble.network/bounties/tachi-20)
- **Particle CS:** its site describes BloxChain as an open-source protocol for single-point-of-failure security, with the BloxChain App and the SandBlox dev platform. No hackathons or prizes are mentioned. — [Particle CS about](https://particle-cs-website.pages.dev/about)
- **Bloxchain docs:** smart accounts have three protected roles (Owner, Broadcaster, Recovery) plus a time lock. — [Bloxchain docs](https://docs.bloxchain.app/introduction/what-is-bloxchain)
- **Name confusion:** Particle Network (a different company) has run many hackathon prizes. Do not conflate the two. — [search results](https://encode.club/chain-abstraction-hackathon)
- **Current Agentic Markets entries targeting Tachi** (repo descriptions, not judged):
  - SatGuard: "GuardedAgent.sol enforces allowlist/blocklist/budget on Tachi EVM Signet. Agent discovers rules by attempting, gets rejected with on-chain proof, reasons and re-plans." — [jram17/satgaurd](https://github.com/jram17/satgaurd)
  - Reign: a PolicyGuard on Tachi Signet with a mandate hash. — [dannytungadi5/reign](https://github.com/dannytungadi5/reign)
  - Frame402: an agent buying text-to-image and text-to-video with 402 payments. — [grey220022/Frame402](https://github.com/grey220022/Frame402)
- **Current entries targeting Bloxchain:**
  - Cash2ETH: a lender reserve in a Bloxchain BasicAccount on Base Sepolia. — [pankaj0695/Agentic-Markets-ETHGlobal](https://github.com/pankaj0695/Agentic-Markets-ETHGlobal)
  - AuraGuard: a Bloxchain Governed Account on Sepolia for escalations. — [AZERINVEST/auraguard-ethglobal](https://github.com/AZERINVEST/auraguard-ethglobal)
  - "Bloxchain-governed DAO" — [colpo560-cyber/agora-agentic-dao](https://github.com/colpo560-cyber/agora-agentic-dao)
  - LEASH (ENS + Bloxchain + Uniswap + Hedera). — [34r7h/agentic-markets issue #3](https://github.com/34r7h/agentic-markets/issues/3)

### Inferences
- First-time sponsors with small prizes usually reward clean, complete compliance with the stated requirement (here: an on-chain allowed action and an on-chain rejected action, shown on the explorer), good docs, and real use of their SDK, more than novelty.
- The Tachi and Bloxchain fields look thinner on GitHub than Hedera's (about 3–4 visible repos each against about 25+ for Hedera). A secondary prize is probably easier to land with modest effort.
- Bloxchain's model (an Owner/Broadcaster/Recovery role split plus time lock) maps neatly onto "agent = broadcaster, human = owner, time-locked escalation". A clean demo of an agent action rejected by role or time lock is the obvious winning shape.

### Gaps
- No winners exist yet for either sponsor. I found no DevRel statements from Tachi or ParticleCS about judging preferences.

## Q5. Which idea types recur (saturated), what did judges or DevRel ask for, and what gaps remain?

### Takeaway
Saturated:
- NL DeFi copilots and portfolio chatbots;
- agent marketplaces where agents hire agents;
- "policy guard / spend-cap wallet" projects, which are now table stakes at this very event;
- liquidation guardians.

What Hedera's prize texts consistently ask for: spending controls, HCS audit logs, ERC-8004 / HCS-14 identity, settlement in HTS USDC, Scheduled Transactions, and real services that agents actually pay for.

Gaps:
- an agent that is audibly profitable (earning and spending, with a P&L reconciled on HCS);
- Hedera-native DeFi actions other than swaps (Bonzo repay/deposit, governance votes);
- HCS-14 and UCP discovery;
- reconciling the ledger against Mirror Node.

### Cited Findings
**What Hedera's prize texts say they want:**
- Mumbai 2026 extra points: spending controls (budgets, per-merchant limits, allowlists, human-in-the-loop above a threshold), HCS-14 / ERC-8004 identity, an HCS spend audit log, A2A/ACP negotiation, HTS USDC, Scheduled Transactions, and the Agent Kit or Hedera MCP. — [ETHGlobal Mumbai Hedera prizes](https://ethglobal.com/events/mumbai/prizes/hedera)
- ETHOnline 2026 complained that x402 on Hedera lacks "actual services". — [ETHGlobal ETHOnline 2026 prizes](https://ethglobal.com/events/ethonline2026/prizes)
- New York 2026 named UCP agent discovery, the OpenClaw Agent Commerce Protocol, HTS, Scheduled Tx, HCS and the Hedera CLI. — [ETHGlobal New York 2026 prizes](https://ethglobal.com/events/newyork2026/prizes)
- Buenos Aires: bonus for "multiple Hedera services or advanced features like human-in-the-loop modes" and for "integrating real-world data sources". — [ETHGlobal Buenos Aires Hedera prizes](https://ethglobal.com/events/buenosaires/prizes/hedera)
- Hedera's 2026 AI Agent Bounty dedicated its largest weekly prize to a "Policy Agent" (policy-constrained agent payments) and required human-in-the-loop on mainnet. — [ai-bounties.hedera.com](https://ai-bounties.hedera.com/)

**Saturated: NL DeFi copilots and wallets.** Winners include Major Gainz, Hedron, Mariposa Plus ([Origins](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-origins-hackathon.md)), Space Lord and Aivy ([Apex](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-apex-hackathon.md)), and HederaPayBot ([HOL](https://hol.org/blog/hedera-ai-hackathon-winners)). Current Agentic Markets entries in this vein:
- Sentra: "watches the live SaucerSwap HBAR/SAUCE price, decides with rules + optional LLM, executes guarded swaps". — [akbar9696/sentra](https://github.com/akbar9696/sentra)
- Sentinel: "a smart-DCA DeFi agent on Hedera testnet". — [buanakeling12/sentinel-hedera-agent](https://github.com/buanakeling12/sentinel-hedera-agent)
- tradynt: "Hedera momentum + news prediction markets". — [genesisbarrios/tradynt](https://github.com/genesisbarrios/tradynt)
- merc: "Agentic market maker for Hedera's liquid staking token". — [DikshitRJ/merc](https://github.com/DikshitRJ/merc)
- lattice: "DeFi treasury agent on Hedera… post-quantum". — [UranusLin/lattice](https://github.com/UranusLin/lattice)

**Saturated: agent marketplaces / agents hiring agents.** Past: HashMind, Novix, HyperAgent. Current Agentic Markets entries:
- AgentPay Market — [garap756/agentpay-market](https://github.com/garap756/agentpay-market)
- AGENTBID — [ZyeL13/agentbid](https://github.com/ZyeL13/agentbid)
- Agent Bazaar — [guzus/agent-bazaar-ethglobal](https://github.com/guzus/agent-bazaar-ethglobal)
- Darwin — [jordanlyall/darwin](https://github.com/jordanlyall/darwin)
- LicenceDesk — [Cubiczan/licencedesk](https://github.com/Cubiczan/licencedesk)
- aegis-agent-market — [SuyashAlphaC/aegis-agent-market](https://github.com/SuyashAlphaC/aegis-agent-market)

**Saturated at this event: policy guards and guardrail wallets.**
- RailGuard ("AI agent wallet on-chain safety rails") — [lepet94/RailGuard](https://github.com/lepet94/RailGuard)
- AegisDesk ("Policy-guarded testnet DeFi agent") — [Seranov67/AegisDesk](https://github.com/Seranov67/AegisDesk)
- Agent Payguard ("policy-gated execution gateway… on Hedera") — [PandiChang/agent-payguard](https://github.com/PandiChang/agent-payguard)
- CapGuard (Uniswap v4 hook spend guard) — [georgeonweb3/capguard](https://github.com/georgeonweb3/capguard)
- KAI (RAMS mandates, HCS audit trail) — [Brickken/kai-ethglobal-agentic-markets](https://github.com/Brickken/kai-ethglobal-agentic-markets)
- SatGuard, Reign and AuraGuard (see Q4).
- Past winner Ognef also did this. — [Ognef](https://ethglobal.com/showcase/ognef-dqsm0)

**Saturated at this event: liquidation guardians.**
- WardFi ("AI liquidation guardian on Hedera") — [AssiaTahi/wardfi](https://github.com/AssiaTahi/wardfi)
- Airbag ("AI liquidation defense inside an onchain Guardrail Wallet") — [Poomchaio/airbag](https://github.com/Poomchaio/airbag)

**Winning architecture precedents:** Contragent hashed structured LLM output to HCS ([showcase](https://ethglobal.com/showcase/contragent-8x0c9)). Inklink separated "AI reasoning from document execution" and verified settlement before proceeding ([showcase](https://ethglobal.com/showcase/inklink-9pqtk)). Ognef's LLM "cannot execute or authorize" ([showcase](https://ethglobal.com/showcase/ognef-dqsm0)).

### Inferences
**Recurring winning patterns**, in order of how often they appear among confirmed winners:
1. HCS as an immutable decision or spend log. Hashing structured decisions is better than dumping raw text.
2. The LLM proposes and deterministic code enforces, with explicit allow, deny or confirm outcomes.
3. A concrete, relatable real-world use case.
4. Several native Hedera services used together, often with no Solidity.
5. An identity or reputation layer (ERC-8004 / HCS-14).
6. Settlement that has really been verified on chain, shown on HashScan in the video.
7. For Hedera-run events, mainnet deployment.

**Saturated, lower odds of standing out:**
- generic NL portfolio or DeFi chat copilots;
- "AI trading agent" on SaucerSwap with an LLM signal;
- agent marketplaces and job boards;
- stand-alone spend-cap or policy wallets (many entries this week; guardrails are now expected, not distinctive);
- liquidation guardians;
- ENS-named trading agents.

**Gaps to exploit tonight**, in rough order of ease:
- **(a) A profitable agent with a clean P&L.** An agent sells one narrow, useful x402 service (for example a Hedera-specific data or risk endpoint) and pays for its own inference or data through x402. Revenue and cost are written to an HCS topic and reconciled against Mirror Node in the README. The "Most Profitable" track has no precedent, and few competitors visibly frame themselves around P&L.
- **(b) Get revenue from other teams' agents.** Many competitors are building x402 buyers and sellers (preflight, Sealy, 402reviews, licencedesk, shopper), so cross-team transactions are realistic.
- **(c) DeFi actions other than swaps.** Bonzo deposit or repay, or an on-chain governance vote, chosen from live data with an HCS decision trail. Most visible Smartest DeFi entries are swap or DCA bots.
- **(d) HCS-14 identity and UCP discovery.** Both are named as extra points, but no past winners or current repos visibly use them; I saw only ERC-8004 in the winners.
- **(e) Show a rejected action as a first-class demo moment.** This is required for Tachi and Bloxchain and also earns guardrail points with Hedera. One "rejected on-chain, here is the tx" story can serve both sponsors.

### Gaps
- I found no recorded DevRel or judge commentary (interviews or X threads) saying explicitly what they wanted more or less of. The "wants" above come from prize texts and winner patterns.
- The competitor snapshot is limited to public GitHub repos whose descriptions mention the event, as of 2026-12-06. Many teams keep repos private until submission, so true saturation is higher than shown.
