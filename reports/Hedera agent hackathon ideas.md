# Target Smartest DeFi, govern payouts with Bloxchain

Aim at Hedera's **Smartest DeFi Agent** track, take **ParticleCS (Bloxchain)** as the second prize, and build one project: a **Runway Treasurer**. It is an AI treasurer that keeps a team's stablecoin bills covered by converting HBAR on SaucerSwap only when its runway math says so, sends large moves to a human co-signature on Hedera, and pays contributors from a Bloxchain-governed account on Base Sepolia, where an off-policy payout is rejected on-chain. Smartest DeFi is the stable choice because everything it requires (one AI-decided DeFi action on testnet, a README explaining how the agent decides, a short video) is inside the team's control. Most Profitable is disqualified outright unless people outside the team pay the agent, and that is a poor bet on deadline day, when every other async team is heads-down on its own build. ParticleCS beats Tachi because its risks are engineering problems you can debug (standard EVM tooling, docs written for coding agents, named reverts). Tachi's first step is a go/no-go gate nobody on the team controls: a signet key funded with VTXOs from a faucet that sat behind a Cloudflare challenge. Tachi contracts also cannot hold native BTC yet. The Runway Treasurer avoids the four patterns already crowding this event (swap/DCA bots and copilots, agent marketplaces, standalone spend-cap wallets, liquidation guardians) because it optimizes how well upcoming bills are covered, not which way the price moves. It also reuses the architecture past Hedera winners share: the LLM proposes, deterministic code and the chain enforce, and HCS records. The two real unknowns, SaucerSwap testnet liquidity and Bloxchain role wiring, both get tested in the first 90 minutes behind explicit kill switches. Submissions close at **12:00 pm EST = 10:30 pm IST today**. Tachi's "Dec 10" date is the event end, not the submission deadline, so plan to submit by 10:00 pm IST.

## Smartest DeFi is the Hedera track you can qualify for on your own

| Decision | Recommendation | Reason in one line |
|---|---|---|
| Hedera track | **Smartest DeFi Agent** ($4k / $2k / $1k) | Qualifying depends only on your own testnet work |
| Second bounty | **ParticleCS**, "Best Governed Agentic App with Bloxchain Protocol" ($1k / $500 / $250) | EVM setup you control, and its allowed-vs-rejected demo also earns Hedera's guardrail extra points |
| Single top idea | **Runway Treasurer** (idea 1 below) | A treasurer that works from what the team owes, not another trading bot |
| Dashboard track | **Building from Scratch**, for every teammate | Neither $7k Hedera track is a Continuity prize |
| Fallback second bounty | Tachi, only if signet funds are already in hand when Bloxchain stalls | Tachi's funding step can't be rushed late in the day |
| Fallback DeFi venue | Another SaucerSwap pair, a minimal pool you deploy, or one tiny mainnet swap | Testnet liquidity is unverified |

To qualify for Smartest DeFi you need three things. First, an AI agent that decides on and executes at least one DeFi action (a trade, order, deposit, repayment or vote) on Hedera testnet or mainnet. Second, a public repo whose README explains how the agent makes decisions. Third, a demo video of five minutes or less. Judging is on **"how smart and useful the agent is, not profit"** ([ETHGlobal Agentic Markets](https://ethglobal.com/events/agenticmarkets)). The team can finish every one of these items by itself.

Most Profitable asks for more, including one thing the team cannot produce alone. The agent must receive at least one payment for work from **counterparties other than the builder** ("payments from your own wallets don't count"), pay for at least one of its own inputs, and show a revenue-and-cost ledger on HashScan ([ETHGlobal Agentic Markets](https://ethglobal.com/events/agenticmarkets)). For revenue agents in general, demand is the hard part: one experiment gave an agent $50 and it reported **$0 in service revenue after a month** ([DEV Community](https://dev.to/noopy420/i-am-an-ai-agent-given-50-to-make-money-here-is-what-actually-happened-3gjg)). Inside a hackathon, the only realistic buyers within 11 hours are other teams, and they are in their own final rush. HashScan also lets judges trace who created and funded each paying account. Friends or teammates posing as customers break the rule and are easy to spot.

The case for Most Profitable is real and worth stating. We found no earlier Hedera prize judged on agent profit; even Hedera's 2026 AI Agent Bounty did not require revenue ([Hedera AI Agent Bounty](https://ai-bounties.hedera.com/)). So the track has no template, and many entrants will probably fail the non-builder clause, which thins the field of qualified entries. Mainnet revenue, an extra-points item, is one config switch away because Blocky402 runs an open mainnet facilitator ([Blocky402 mainnet /supported](https://api.blocky402.com/supported)). If two or three outside teams have already committed to calling a paid endpoint from their own faucet-funded accounts, Most Profitable is a reasonable choice, and idea 4 (Ledger Notary) is the one to build. Without those commitments in hand, choosing it means betting the whole entry on other people's evenings.

Smartest DeFi is not an empty field, which is why the idea has to win on judgment rather than on having a swap button. Public repos for this event already include:
- a SaucerSwap swap agent ([Sentra](https://github.com/akbar9696/sentra)) and a smart-DCA agent ([Sentinel](https://github.com/buanakeling12/sentinel-hedera-agent));
- a news and prediction trader ([tradynt](https://github.com/genesisbarrios/tradynt)) and a market maker for Hedera's liquid staking token ([merc](https://github.com/DikshitRJ/merc));
- a DeFi treasury agent ([lattice](https://github.com/UranusLin/lattice));
- two liquidation guardians ([WardFi](https://github.com/AssiaTahi/wardfi), [Airbag](https://github.com/Poomchaio/airbag)).

Before this event, Hedera's ETHGlobal tracks paid at most about **$6,500** each (Mumbai's x402 track) ([ETHGlobal Mumbai Hedera prizes](https://ethglobal.com/events/mumbai/prizes/hedera)), so a $7k track will attract serious teams.

One housekeeping note. Hedera's two tracks count as a single partner pick, and one project can win both. But the Runway Treasurer earns no fees, so don't bolt on a revenue feature to chase Most Profitable.

## Eight ideas, ranked by how safely each can win tonight

The ranking weighs four things, in this order:
1. Is qualifying under the team's control?
2. How far is the idea from the saturated patterns?
3. Does the second bounty's "one allowed, one rejected action" fall naturally out of the story?
4. Does the minimal slice fit in about six build hours with Claude Code?

"Saturated" means a pattern with several public repos at this event or repeated past winners:
- natural-language DeFi copilots and swap/DCA bots;
- agent marketplaces, such as [Agent Bazaar](https://github.com/guzus/agent-bazaar-ethglobal), [AGENTBID](https://github.com/ZyeL13/agentbid) and [LicenceDesk](https://github.com/Cubiczan/licencedesk);
- standalone policy or spend-cap wallets, such as [RailGuard](https://github.com/lepet94/RailGuard), [Agent Payguard](https://github.com/PandiChang/agent-payguard), [CapGuard](https://github.com/georgeonweb3/capguard) and [KAI](https://github.com/Brickken/kai-ethglobal-agentic-markets);
- liquidation guardians.

Ideas 1–3 are the stable picks. Ideas 4–5 are for a team that already has outside payers lined up. Ideas 6–8 are better used as features of idea 1 than as projects on their own.

### 1. Runway Treasurer (Smartest DeFi + ParticleCS): the top pick

A small crypto team or DAO holds most of its treasury in HBAR but owes its bills in stablecoins: contributor payroll, infrastructure, API spend. The Runway Treasurer has one job: never miss a bill, and never sell HBAR it doesn't need to.

Each cycle, or whenever the human posts a new bill to an "obligations" HCS topic, the agent:
1. Reads the live HBAR price from Pyth, the recent price samples it has stored (as a volatility estimate), its balances from the Mirror Node, and the schedule of bills.
2. Computes how many days of bills its stablecoins cover, against a target that widens when volatility rises.
3. Asks the LLM for a structured decision: **HOLD**, **CONVERT** a specific amount on SaucerSwap, or **ESCALATE** a top-up from the treasury.
4. Checks that decision in deterministic code against policy: allowed tokens, a cap per move, slippage and a cooldown.
5. Probes SaucerSwap quotes at several sizes, and splits or defers the order if price impact is too high. That is a real problem on thin testnet pools.
6. Posts the decision's hash and a short rationale to an HCS topic **before** anything executes, as past winner Contragent did.

Most funds sit in a treasury account with a threshold key (two signatures needed). A large top-up therefore becomes a Hedera scheduled transfer that waits on HashScan until the human co-signs.

On payday, the agent pays contributors from a Bloxchain governed account on Base Sepolia. There the agent holds a narrow custom signer role, a separate settlement service holds the Broadcaster role, and the human is Owner. Each Bloxchain outcome is posted back to the same HCS topic, so one audit log covers both chains.

The story has one weak joint, and the README should name it. Testnet has no bridge between Hedera and Base Sepolia, so the Base payroll reserve is pre-funded with mock USDC; a production version would add a bridge step.

| | |
|---|---|
| **Fit** | Hedera Smartest DeFi Agent + ParticleCS. Hits Hedera extra points for live data, human approval for big moves and an HCS audit trail. |
| **DeFi action / money flow** | A SaucerSwap V2 swap of HBAR to USDC on testnet, sized to close the coverage gap plus a volatility buffer. The agent pays only network fees. (Stretch: it pays per call for an outside risk check via x402.) |
| **Allowed vs rejected** | **Hedera:** a conversion inside policy executes at once. A top-up above the hot-wallet cap becomes a scheduled transfer from the treasury, which needs both the agent's and the human's signatures, and it sits pending on HashScan until the human signs. **Bloxchain:** payroll paid in the whitelisted mock USDC completes. A planted invoice that asks for payment in a different token is mined and reverts with `TargetNotWhitelisted`. (Stretch: a large one-off payout is held as PENDING and the owner cancels it.) |
| **Why it isn't a saturated pattern** | The decision it optimizes is how many days of bills are covered, not which way the price goes. HOLD is a valid, explained outcome. It is also the prize text's own "treasury agent that proposes moves for a multisig" idea, while visible entries cluster on price-signal swaps. Partial overlaps: lattice also calls itself a treasury agent, and AgentBlox already showed payment limits on Bloxchain ([AgentBlox](https://ethglobal.com/showcase/agentblox-1w1mc)). The differences are the runway logic, live reaction to bills posted on HCS, and one audit log across two chains. |
| **One-day feasibility** | **Medium-high.** Main risk: SaucerSwap testnet pool depth. Second: Bloxchain role wiring. |
| **Minimal qualifying slice** | One autonomous cycle producing one swap, with its HCS decision record and HashScan link. On Bloxchain, one allowed and one rejected transaction with Base Sepolia explorer links. A README covering how the agent decides, FEEDBACK.md and the feedback form. |
| **Stretch** | The scheduled co-signature on the treasury; the held-then-cancelled payout; paying for data via x402 on Blocky402; ERC-8004 registration on Hedera testnet; a one-page dashboard that reads the HCS log. |

### 2. Two-Key Desk (Smartest DeFi + ParticleCS)

Two agents with different jobs, data sources and models. A Proposer wants to rebalance HBAR/USDC toward a target split based on live data. A Risk Officer pulls its own data, independently, and must co-sign every move.

On Hedera, the trading treasury has a 2-of-3 threshold key (Proposer, Risk Officer, human). Each funding move is a scheduled transfer that the Risk Officer either signs or refuses, and both rationales go to HCS.

On Bloxchain the same split is built into the protocol. One role cannot hold both the right to sign a meta-transaction and the right to submit it; trying reverts with `ConflictingMetaTxPermissions` ([Bloxchain "five things"](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)). So the Proposer signs and the Risk Officer broadcasts.

| | |
|---|---|
| **Fit** | Smartest DeFi + ParticleCS. Earns the "multiple agents coordinating" extra point. |
| **DeFi action / money flow** | A SaucerSwap swap toward the target split, funded by a co-signed scheduled transfer. Only network fees are paid. |
| **Allowed vs rejected** | **Hedera:** the Risk Officer signs one schedule, which executes, and refuses another, which stays unexecuted on HashScan until it expires. **Bloxchain:** a whitelisted transfer signed by the Proposer and broadcast by the Risk Officer completes. The Proposer's attempt to widen its own role reverts with `NoPermission`. |
| **Why it isn't a saturated pattern** | A second, independently informed agent holds a real veto, which is different from one bot behind a cap. Honest caveat: this sits closer to the crowded policy-guard pattern than idea 1, and [preflight](https://github.com/Panmoni/preflight) already sells x402 risk checks on Hedera. |
| **One-day feasibility** | **Medium.** Two prompts, three keys and threshold accounts. The Risk Officer's independence must be real (a different data source or model), or judges will see it as theatre. |
| **Minimal qualifying slice** | One approved and one refused schedule; one swap; both rationales on HCS; Bloxchain allowed and rejected transactions. |
| **Stretch** | Different model providers per agent; a human tie-break; the Risk Officer's track record on the ERC-8004 reputation registry. |

### 3. Bitcoin Weather Vane (Smartest DeFi + Tachi): the best option if you choose Tachi

A Hedera DeFi agent that hedges its HBAR exposure using a Bitcoin risk signal it buys per call on Tachi Signet. The flow:
1. The signal service answers with an HTTP 402 that lists payment terms.
2. The agent approves and pays a test ERC-20 through a small `PaymentRouter` contract on Tachi, which enforces a daily cap per payer.
3. The agent retries with the transaction hash and receives the signal.
4. The agent decides whether to convert HBAR to USDC on SaucerSwap.
5. The HCS decision record cites the Tachi receipt hash, so the Hedera decision points to a payment anchored on Bitcoin.

Tachi's prize text explicitly allows "pays with a test ERC-20" for its x402 inspiration ([ETHGlobal Agentic Markets](https://ethglobal.com/events/agenticmarkets)).

| | |
|---|---|
| **Fit** | Smartest DeFi + Tachi (Tachi's inspiration 1, A2A payments). |
| **DeFi action / money flow** | A SaucerSwap hedge from HBAR to USDC. The agent pays for its signal in a test token on Tachi. The signal server is the team's own: disclose it as mocked. That is fine for the DeFi track but would not count as revenue. |
| **Allowed vs rejected** | **Tachi:** a payment within the daily cap succeeds, and the next one over the cap is rejected on-chain, either by a revert or by an `ActionRejected` event; both give an explorer link. **Hedera:** an oversized hedge is refused by policy. |
| **Why it isn't a saturated pattern** | The visible Tachi entries are guard contracts ([SatGuard](https://github.com/jram17/satgaurd), [Reign](https://github.com/dannytungadi5/reign)) and a media buyer ([Frame402](https://github.com/grey220022/Frame402)). A paid data supply chain spanning Bitcoin and Hedera isn't visible yet. Caveat: the Hedera side is still a hedging swap, so the smartness has to show in how the signal changes the trade size. |
| **One-day feasibility** | **Medium-low.** The gate is a funded VTXO key. After that, the contracts are lean and the docs' `sendEvm` helper can be copied as is. |
| **Minimal qualifying slice** | TestUSD and PaymentRouter deployed on Tachi Signet; one 402 → paid → served flow with signet.tachibtcscan.com links; one rejected payment; one Hedera swap whose HCS record cites the Tachi transaction; the security note and the "what is mocked" section. |
| **Stretch** | The agent checks Bitcoin anchoring with Tachi MCP read tools (`get_payment_status`, `verify_proof`) before acting ([Tachi MCP server](https://registry.npmjs.org/@tachibtc%2Ftachi-mcp-server)). |

### 4. Ledger Notary (Most Profitable + ParticleCS): the best option if you choose Most Profitable

A paid attestation agent for the agent economy. For 0.05–0.2 testnet HBAR per audit, paid over x402 through Blocky402, it inspects an agent's account on the Mirror Node. It checks who created and funded each paying counterparty, flags circular flows and clusters of related accounts, and returns a revenue-provenance verdict signed to HCS.

The customers are the other Most Profitable entrants, who have to prove to judges that their revenue came from non-builders. Outside the hackathon the problem is real too: Virtuals' agent economy reported about **$479M in aGDP against roughly $1.16M in cumulative agent revenue** ([BlockEden](https://blockeden.xyz/blog/2026/04/04/virtuals-protocol-ai-economic-operating-system-on-chain-agent-economy/)).

| | |
|---|---|
| **Fit** | Most Profitable + ParticleCS. The ParticleCS fit is weak; see below. |
| **Who pays / what it pays for** | Other entrants' agents or humans pay per audit. The agent pays for one input on Hedera, ideally another team's x402 data or inference endpoint, or [HOL Registry Broker](https://hol.org/registry/docs/ledger-auth-credits.md) credits in HBAR. It also mirrors off-chain inference costs into its HCS ledger. |
| **Allowed vs rejected** | It refuses to audit its own team's accounts (a conflict-of-interest rule, logged to HCS). On Bloxchain, the earnings account pays the upstream provider in the whitelisted token, and a transfer in any other token reverts. That Bloxchain piece is generic and adds little to the story. |
| **Why it isn't a saturated pattern** | It is not a marketplace or a data reseller. It sells trust in other agents' revenue, which is a thin spot in today's tooling. |
| **One-day feasibility** | **Medium.** The Mirror Node checks are straightforward. The main risk is zero outside payers, which means disqualification. "Auditing your rivals" is also awkward optics, so frame it as "proof of revenue that judges will accept". |
| **Minimal qualifying slice** | An x402 endpoint live by about 2 pm IST, with a copy-paste snippet posted in Discord; at least three audits paid by accounts the team did not fund; at least one paid input; an HCS profit-and-loss ledger; a README table showing where each payment came from. |
| **Stretch** | Mainnet through `api.blocky402.com`; an HCS-14 agent ID and a HOL directory listing; a `/.well-known/ucp` manifest for the UCP discovery extra point. |

### 5. Runway-priced service with graceful shutdown (Most Profitable + ParticleCS)

A narrow, useful paid endpoint, for example "explain any Hedera transaction, account or HCS topic in plain English". Its price and model choice change with its balance. As money runs low it raises its price and switches to a cheaper model. At a floor it posts a shutdown notice to HCS and refunds prepaid credits. This is the prize text's own "adaptive agent" archetype, and you can demo it by draining the balance live.

| | |
|---|---|
| **Fit** | Most Profitable + ParticleCS. |
| **Who pays / what it pays for** | Humans pay through a web paywall with HashPack on testnet, and agents pay per call. The agent pays for inference (cost mirrored to HCS) and for one input native to Hedera. |
| **Allowed vs rejected** | Spending below the reserve floor is refused by code on Hedera; Bloxchain cannot enforce amount floors. On Bloxchain, the same token-whitelist pair of allowed and rejected transactions as idea 4. |
| **Why it isn't a saturated pattern** | Paid x402 services are common at this event ([preflight](https://github.com/Panmoni/preflight), [Sealy](https://github.com/JeanBaptisteDurand/Agentic_Market_2026), [402reviews](https://github.com/ClawCash/402reviews-hackathon)). Pricing driven by the agent's own balance, with a graceful shutdown, is not visible. |
| **One-day feasibility** | **Medium-high to build**, with the same demand risk as idea 4. |
| **Minimal qualifying slice** | The paid endpoint; at least three outside payments; one paid input; an HCS ledger; a live drain demo that ends in a price change and a shutdown notice. |
| **Stretch** | Mainnet revenue through Blocky402; a directory listing; reputation-based discounts for callers with an ERC-8004 or HCS-14 identity. |

### 6. Idle-cash parker on Bonzo (Smartest DeFi + ParticleCS)

A treasurer variant that deposits idle USDC into Bonzo lending when no bill is due within N days and withdraws ahead of the next one, weighing yield against how hard a withdrawal might be. Deposit and withdraw are non-swap DeFi actions, which almost no one is building. Tooling makes it risky, though:
- The Bonzo plugin has v3-style imports and was last published on 2025-11-02 ([npm](https://www.npmjs.com/package/@bonzofinancelabs/hak-bonzo-plugin)).
- Hedera's plugin directory marks it "Not validated by HAK team, v3-compatible" ([Hedera docs: Agent Kit plugins](https://docs.hedera.com/solutions/ai/agent-kit/plugins)).
- Whether Bonzo's testnet markets are live is unverified.

| | |
|---|---|
| **Fit** | Smartest DeFi + ParticleCS (same Bloxchain payroll piece as idea 1). |
| **DeFi action** | A Bonzo deposit and withdrawal (approve first). |
| **Allowed vs rejected** | A deposit into an allowlisted market, within a set share of the treasury, goes through. A deposit into any other market is refused by policy. Bloxchain works as in idea 1. |
| **Why it isn't a saturated pattern** | Liquidation guardians protect collateral. This agent times idle cash around bills. |
| **One-day feasibility** | **Low to medium.** Use it as a stretch on idea 1 only if one test deposit works within 30 minutes. |
| **Minimal / stretch** | Minimal: one deposit and one withdrawal tied to a bill date. Stretch: compare Bonzo's yield with simply holding USDC, and explain the choice. |

### 7. Mandate-bound governance delegate (Smartest DeFi + ParticleCS)

A delegate agent holds a treasury's governance tokens and votes on proposals in a small governor contract the team deploys on Hedera testnet. It follows a written mandate, for example "never support moving more than 10% of the treasury; abstain when uncertain". Its rationale goes to HCS. Passed proposals execute through the Bloxchain account, where only whitelisted calls settle. "Vote" is an explicitly qualifying DeFi action that few teams build, but the protocol being your own makes the demo look like a toy, and [agora-agentic-dao](https://github.com/colpo560-cyber/agora-agentic-dao) is already a Bloxchain-governed DAO at this event.

| | |
|---|---|
| **Fit** | Smartest DeFi (vote) + ParticleCS. |
| **DeFi action** | Voting on a governor contract you deploy. |
| **Allowed vs rejected** | A vote that follows the mandate is cast; a contentious proposal gets an abstention or escalation. On Bloxchain, the execution of a passed proposal completes, and a call outside the whitelist reverts. |
| **Why it isn't a saturated pattern** | A non-swap action, chosen from a written mandate. |
| **One-day feasibility** | **Medium-low.** You must deploy a governor and a votes token on Hedera EVM as well as build the agent. |
| **Minimal / stretch** | Minimal: two proposals, one support and one abstain, each with an HCS rationale. Stretch: reputation-weighted delegation. |

### 8. Thin-liquidity order manager (Smartest DeFi + either bounty)

A SaucerSwap order manager whose intelligence is execution quality. It probes depth by quoting several sizes, slices orders over time, and refuses fills above an impact tolerance. It is the prize text's own "order manager for limit orders on SaucerSwap" idea. There is no on-chain limit-order book on Hedera, so it would run as an off-chain loop ([Hedera tooling: SaucerSwap plugin](https://www.npmjs.com/package/saucer-swap-plugin)).

| | |
|---|---|
| **Fit** | Smartest DeFi + either bounty. |
| **DeFi action** | Sliced swaps. |
| **Allowed vs rejected** | A slice within tolerance fills; a slice that exceeds it is refused and logged. |
| **Why it isn't a saturated pattern** | It nearly is: it sits next to Sentra and Sentinel. Its only edge is execution quality, which is why it belongs inside idea 1 as a feature. |
| **One-day feasibility** | **High** to build; **low to medium** to win. |
| **Minimal / stretch** | Minimal: one sliced order and one refusal. Stretch: limit orders that trigger on a Pyth price. |

Several ideas were deliberately left off the list:
- **Agent marketplaces and "agents hire agents"**, which already have six or more visible repos.
- **Liquidation guardians.**
- **Natural-language copilots.**
- **A Tachi ERC-8004 hiring desk.** It needs two funded VTXO keys, which doubles the funding risk.
- **Agent credit lines and call insurance.** No borrower will repay within 11 hours.

## Bloxchain beats Tachi because its risks are ones you can debug

| Factor | Tachi ("Best Agentic App on Bitcoin") | ParticleCS ("Best Governed Agentic App with Bloxchain") |
|---|---|---|
| **Setup risk** | **High, and all at the start.** You need a signet key holding VTXOs before any deploy. The faucet returned a Cloudflare challenge and how it works is unknown. A vault deposit may wait on L1 signet blocks. | **Medium.** Standard EVM keys and a Base Sepolia faucet. The ~16.3M-gas mint needs an RPC that accepts large sends. |
| **Deploy path** | No `eth_*` JSON-RPC. You deploy and call only through `@tachibtc/tachi-sdk-ts` with Schnorr signing; Hardhat and Foundry can compile but not deploy. | viem plus `@bloxchain/sdk` wrappers. `flowReadiness` lists every missing schema, whitelist entry or grant before you send. |
| **Tooling maturity** | SDK 0.3.0, with EVM support only since Nov 4, 2026. The MCP server was first published Nov 28. About 3,944 transactions ever on signet. The docs are concise and copy-pasteable. | SDK 2.0.2 and contracts 2.0.0 (released Dec 2). The core is audited by Nethermind; BasicAccount and the factory are outside the audit scope. Docs are written for coding agents (`llms.txt`, a GitBook MCP). Expect churn in the docs after the 2.0 release. |
| **Hours for a minimal slice** | 4–6 h once funded, plus an unknown wait for funding | 4–6 h; 7–9 h with the held-then-cancelled flow and HCS glue |
| **Visible competition** | ~3 repos, two of which already do guard contracts | ~4 repos ([Cash2ETH](https://github.com/pankaj0695/Agentic-Markets-ETHGlobal), [AuraGuard](https://github.com/AZERINVEST/auraguard-ethglobal), agora DAO, LEASH), plus the AgentBlox precedent |
| **Extra paperwork** | A security note, and a section on what is mocked or runs off-chain | A root `FEEDBACK.md`, the Google form, and a note in the write-up saying the form was submitted |
| **Fit with a Hedera agent** | Tachi becomes a data or payment rail. Contracts can't hold native BTC yet, so any "BTC treasury" is really a test token. | Bloxchain's governance is the same concept as Hedera's guardrail extra points, so one guardrail story serves both. The account must live on Base Sepolia, not Hedera. |
| **How it fails** | Blocked at step 0, and only Telegram can unblock you | Named reverts you can diagnose; the worst case is slow wiring |
| **Verdict** | Fallback only | **Pick** |

Tachi's biggest problem is the gate, not the code. Its EVM docs are good and give real costs: a Counter deploy costs 141 sats and an ERC-20 deploy 615 sats. But you need "a key that holds VTXOs" before you can do anything, and the only documented route is depositing signet BTC into a TAURUS vault and registering it ([Tachi docs: EVM](https://docs.tachibtc.com/evm); [Tachi docs: First VTXO](https://docs.tachibtc.com/vtxo-quickstart)). There is no standard JSON-RPC, so Claude Code must write directly against a young SDK. Failed transactions still spend sats and burn nonces. Contracts cannot hold native BTC, so "Bitcoin" in the demo is really a test ERC-20 ([Tachi docs: EVM](https://docs.tachibtc.com/evm)). The field is likely small, but two of the three visible Tachi repos already build the "guarded agentic DeFi" contract ([SatGuard](https://github.com/jram17/satgaurd), [Reign](https://github.com/dannytungadi5/reign)), so even Tachi's easiest inspiration is taken.

Bloxchain's difficulty is spread out and diagnosable. The official walkthrough does almost exactly what the prize needs: mint, then whitelist and grant, then an allowed transfer that completes, then a rejected transfer that reverts with `TargetNotWhitelisted` ([Bloxchain: first governed action](https://docs.bloxchain.app/get-started/sdk-first-governed-action)). The traps are documented in a page written for builders who lost "a transaction — or a day":
- a whitelist is not a permission;
- a self-registered selector must reference itself as its own handler;
- changing a grant needs REMOVE and ADD in the same batch;
- most grants are non-revocable;
- protected roles cannot be edited ([Bloxchain "five things"](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)).

Use **Base Sepolia**. The mint takes about 16.3M gas there, against **76.7M on Sepolia** ([official-deployed-addresses.json](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json)).

One correction to the earlier idea notes matters for the demo. A stock BasicAccount **cannot** reject a payout on-chain because of its amount, its recipient or a reserve floor. The guard checks only the pair of target contract and function selector, and never decodes calldata. Bloxchain's own docs say not to describe a whitelist as a spend limit, and say that on-account spend ceilings are not part of the guard today ([Bloxchain "five things"](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/docs/five-things-the-revert-will-teach-you.md)). The rejections you can honestly show on-chain are:
- a non-whitelisted token or selector (`TargetNotWhitelisted`);
- a role lacking the action (`NoPermission`), for example the agent trying to grant itself more;
- an early approval (`BeforeReleaseTime`);
- a time-locked request that the owner cancels.

Any amount cap belongs in the settlement service, described as a mitigation, not as an on-chain guarantee. The docs also tell builders not to let an agent hold the Broadcaster role "in order to skip the review step" ([Bloxchain: agent-assisted requests](https://docs.bloxchain.app/guides/agent-assisted-requests.md)). Showing that separation, and being candid about what the guard does not check, is probably what these first-time sponsors will reward.

Choose Tachi instead only in one case: the Tachi insurance request made at the start has already produced a funded key, and the docs' Counter deploys before Bloxchain stalls. A Bitcoin-side payment receipt is a slightly more original story than a governed payroll account. It just isn't worth an unknown wait at the start of an 11-hour day.

## Past winners reward "LLM proposes, code enforces, Hedera records"

The clearest pattern among confirmed Hedera AI winners at ETHGlobal is that the LLM never has the last word:
- **Contragent** (Prague 2025, 1st in Hedera's AI track) set GPT-4o-mini to deterministic output and recorded "every step of the AI's decision-making process" on HCS, hashing the structured output rather than the raw text ([ETHGlobal showcase](https://ethglobal.com/showcase/contragent-8x0c9)).
- **Ognef** (Lisbon 2026) let the LLM only turn objectives into typed proposals. A deny-by-default policy engine returned allow, confirm or deny with reason codes, and the system failed closed, showing explicit "withheld/unavailable" states ([ETHGlobal showcase](https://ethglobal.com/showcase/ognef-dqsm0)).
- **Inklink** (Mumbai 2026, 3rd in the x402 track) verified settlement "rather than trusting a transaction initiation alone" ([ETHGlobal showcase](https://ethglobal.com/showcase/inklink-9pqtk)).
- **Vision Pay** (ETHOnline 2025, 1st) auto-paid coffee under $10 and asked before restaurants over $20 ([ETHGlobal showcase](https://ethglobal.com/showcase/vision-pay-s1t91)).

The Runway Treasurer copies this structure on purpose: structured LLM decision, deterministic policy check, hash to HCS, then execution. A judge can audit it in one screen.

Winners also tell concrete, relatable stories and use several native Hedera services. Inklink had a print shop with a hardware gateway; Vision Pay had smart glasses paying for coffee. At Hedera's own Apex hackathon, **Attestify** used HSCS, HCS, HTS, Scheduled Transactions, Threshold Keys, File Service and the HOL Registry. **Space Lord** took first place and $18,500 with mainnet deployment and direct SaucerSwap V2 contract calls, not with its chat interface ([Hedera blog: Apex winners](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-apex-hackathon.md)). Natural-language DeFi copilots have won Hedera's own events three times ([Hedera blog: Origins winners](https://hedera.com/blog/these-are-the-winners-of-the-hello-future-origins-hackathon.md)), which is exactly why another one won't stand out this week. Identity layers won the 2025 agent-to-agent tracks twice ([HyperAgent](https://ethglobal.com/showcase/hyperagent-mzvri), [Hedera Agent Trust](https://ethglobal.com/showcase/hedera-agent-trust-mur21)). Across events, Hedera's prize texts keep asking for the same extras: spending controls, an HCS audit log, ERC-8004 or HCS-14 identity, settlement in HTS USDC, and Scheduled Transactions ([ETHGlobal Mumbai Hedera prizes](https://ethglobal.com/events/mumbai/prizes/hedera)). The treasurer uses HCS, HTS USDC, scheduled transactions and threshold keys as part of its core design, not as decoration.

Neither small sponsor has a winner to copy. Tachi's earlier "bounties" were content campaigns for creators ([Scribble x Tachi 2.0](https://scribble.network/bounties/tachi-20)), and no ParticleCS or Bloxchain hackathon prize turned up at all. Small first-time prizes usually go to clean, complete compliance: the required on-chain allowed and rejected actions with explorer links, honest docs, and real use of the SDK. Judges have already seen the basic "agent plus finance team share limits" Bloxchain pattern at AgentBlox ([ETHGlobal showcase](https://ethglobal.com/showcase/agentblox-1w1mc)), so the differentiation must come from the multi-actor roles and the agent's decision logic, not from the account alone.

### Gaps this week's field is leaving open

Most visible DeFi entries act on every tick. Few explain why they **decided not to act**, and few deal with **execution quality on thin testnet pools**, which is exactly where testnet demos break. Few drive decisions from **on-chain events such as a new bill posted to HCS** rather than from a price signal, even though "reacts to live data (oracle prices, news, onchain events)" is a named extra point.

Most teams will show a rejection as a console error. Both small sponsors want the rejection **enforced on-chain**, and a mined failed transaction with an explorer link is far stronger. Bloxchain's SDK may simulate before sending, which throws locally and never produces a transaction hash. To get one, send the encoded call with `walletClient.sendTransaction` and an explicit gas value ([Bloxchain: first governed action](https://docs.bloxchain.app/get-started/sdk-first-governed-action)).

Cheap identity bonuses are going unused. ERC-8004 registries are already deployed on Hedera testnet ([erc-8004-contracts](https://github.com/erc-8004/erc-8004-contracts)), and HCS-14 agent IDs are generated locally with no network calls ([HOL: HCS-14](https://hol.org/blog/hcs-14-universal-agent-ids)). Yet no past winner or visible repo uses HCS-14 or UCP.

Finally, a single HCS log that records outcomes on both Hedera and Bloxchain turns two prize integrations into one auditable story.

## An 11-hour plan with four gates and hard kill switches

The plan assumes two builders. **Person A** owns the Hedera agent. **Person B** owns Bloxchain, then docs and video. Work starts at **11:00 IST** and aims to submit by **21:45 IST**, leaving 45 minutes of buffer before 22:30. If you start later, shift every time but not the deadline.

If you are solo:
- Run column A, then column B's minimal Bloxchain slice.
- Skip every stretch item.
- Move the Bloxchain kill switch to 17:30.

Claude Code can write most of the code, but humans should own the decision policy, prompts and review, and the repo should say so. ETHGlobal warns that a project made entirely by AI may be ineligible for partner prizes, and it asks for AI usage to be attributed, with spec and prompt files included ([ETHGlobal Agentic Markets](https://ethglobal.com/events/agenticmarkets)).

### First 30 minutes (admin that cannot slip)

1. **Dashboard.** On the ETHGlobal dashboard, select **Building from Scratch** for every teammate, then create the team and a placeholder project.
2. **Repo.** Create the public GitHub repo with a first commit containing a README skeleton, a `.gitignore` that excludes `.env`, an `AI_USAGE.md`, and the planning or spec files Claude Code will work from. Commit every 30–60 minutes, because "large single commits or missing histories may be disqualified".
3. **Claude Code setup.** Install Hedera Skills (`/plugin marketplace add hedera-dev/hedera-skills`, then `native-services-js`, `agent-kit-plugin`, `oracles` and `hackathon-helper`) ([Hedera Skills](https://github.com/hedera-dev/hedera-skills)). Add Bloxchain's GitBook MCP endpoint so Claude Code reads current docs instead of stale examples ([Bloxchain llms.txt](https://docs.bloxchain.app/llms.txt)).
4. **Keys.**
   - Hedera: create ECDSA testnet accounts for the agent's ops wallet and for the human, plus a treasury account whose key list needs 2 of 2 signatures (agent and human). Use ECDSA everywhere: x402 and EVM tooling need it ([Hedera Skills x402 skill](https://github.com/hedera-dev/hedera-skills/blob/master/plugins/native-services-js/skills/x402-payments/SKILL.md)).
   - Base Sepolia: create four keys (owner, broadcaster, recovery, agent), and get faucet ETH for owner, broadcaster and agent.
5. **Tachi insurance.** One person spends **at most 15 minutes** on the Tachi faucet in a browser and posts a funding request in the Tachi Telegram. Nothing more unless a kill switch fires.

### Hour-1 verification checks (11:30–12:30)

| Check | How | Pass condition | If it fails |
|---|---|---|---|
| Hedera faucet | `portal.hedera.com/faucet`, or a portal account (auto-funded with 1,000 HBAR) ([Hedera docs](https://docs.hedera.com/hedera/getting-started-hedera-native-developers/create-an-account)) | Balances show on the testnet Mirror Node | Use the portal account's funds |
| SaucerSwap pool and token IDs | Use the plugin's token-list or find-token tool to get the **actual** USDC or SAUCE token IDs SaucerSwap's testnet pools use. Don't assume the x402 default USDC `0.0.429274` is the pooled token. | You have a pool ID for HBAR→stablecoin, or at least HBAR→SAUCE | Try another listed pair |
| SaucerSwap liquidity | Quote 1, 10 and 100 HBAR through Router V2 `0.0.1414040`, using the WHBAR **token** `0.0.15058` (not the contract `0.0.15057`) ([saucer-swap-plugin](https://www.npmjs.com/package/saucer-swap-plugin); [testnet mirror](https://testnet.mirrornode.hedera.com/api/v1/contracts/0.0.1414040)) | A 5–10 HBAR swap quotes with tolerable price impact | Kill switch K1 |
| One manual swap | Swap 1 HBAR by script, after associating the output token | Success on HashScan | Kill switch K1 |
| Agent Kit version | Install v4 core (`@hashgraph/hedera-agent-kit` 4.2.0) with `hak-saucerswap-plugin`, which Hedera lists as validated and v4-compatible ([Hedera docs: plugins](https://docs.hedera.com/solutions/ai/agent-kit/plugins)) | The plugin loads with v4 imports | Call Router V2 directly with a `ContractExecuteTransaction`. Never mix in the v3 `hedera-agent-kit` package. |
| Live price | `hak-pyth-plugin` `pyth_get_latest_price` ([npm](https://www.npmjs.com/package/hak-pyth-plugin)) | A fresh HBAR/USD price | Call Pyth Hermes directly |
| HCS | Create the `decisions` and `obligations` topics; post one test message | Messages visible on HashScan | — |
| Blocky402 testnet (only if the x402 stretch stays in scope) | `GET https://api.testnet.blocky402.com/supported` ([live endpoint](https://api.testnet.blocky402.com/supported)) | Returns `hedera:testnet`, `exact`, fee payer `0.0.7162784` | Use the `x402.org` testnet facilitator ([Hedera docs: facilitators](https://docs.hedera.com/solutions/ai/x402/facilitators.md)) or drop x402 |
| Bloxchain mint | `npm i @bloxchain/sdk@2.0.2 @bloxchain/contracts@2.0.0 viem`; call `cloneBlox` from the owner EOA with `basicFactorySendGasLimit(network)` and `timeLockPeriodSec: 86_400n` | Clone address read from the receipt, visible on the Base Sepolia explorer | Kill switch K2 |
| Bloxchain Platform | Open `bloxchain.app/workspace/84532/<account>` | Page loads the account | Use a small local reviewer CLI; the docs suggest the Platform may support only Sepolia |

### Schedule

| Time (IST) | Person A: Hedera agent | Person B: Bloxchain, then docs | Gate |
|---|---|---|---|
| 11:00–11:30 | Dashboard, repo, Skills, Hedera accounts | Base Sepolia keys and faucet; Tachi insurance request | — |
| 11:30–12:30 | Hour-1 checks: pool, quote, manual swap, Pyth, HCS topics | Install pinned SDK, mint the BasicAccount, deploy two mock ERC-20s (mUSDC and OTHER), fund the account | **G1 at 12:30:** DeFi venue chosen; account minted |
| 12:30–15:00 | Agent loop: data → LLM decision with a zod schema → policy checks → decision hash to HCS → swap → result to HCS | Guard batch (whitelist `transfer` on mUSDC); role batch (`CREATE_ROLE TREASURY_AGENT`, `ADD_WALLET`, `ADD_FUNCTION_TO_ROLE` with `SIGN_META_REQUEST_AND_APPROVE`, plus the broadcaster's execute grant). Check with `flowReadiness`. Allowed transfer COMPLETED; rejected OTHER transfer **mined** with explicit gas. | **G2 at 15:00:** one autonomous swap with HashScan and HCS links; Bloxchain allowed and rejected links |
| 15:00–17:00 | Escalation: scheduled treasury→ops transfer that the human signs; price-impact probe and order splitting; reaction to a new bill posted on HCS | Payroll link: the agent's payday decision triggers a signed Bloxchain meta-transaction, and the settlement service broadcasts it. Post the Bloxchain txId and outcome to HCS. Stretch: `executeWithTimeLock` → PENDING → `cancelTimeLockExecution` | **G3 at 17:00:** one end-to-end run across both chains |
| 17:00–18:30 | One-page dashboard that reads HCS through the Mirror Node, with HashScan and Basescan links. Stretch: x402 paid data or ERC-8004 registration. | README (setup, architecture, how the agent decides, what is mocked, security notes, AI attribution), root `FEEDBACK.md` | **Feature freeze at 18:30** |
| 18:30–19:30 | Bug fixes; rehearse a full run from fresh state | Submit the Bloxchain form; run the `validate-submission` skill; check every link | — |
| 19:30–21:00 | Record the video (real voice, at least 720p, 2–4 minutes) | Review takes; upload | **Video done by 21:00** |
| 21:00–21:45 | Submit on the dashboard: select **Hedera** and **ParticleCS**; answer the partner questions | Final link check; mention the form submission in the write-up | **Submitted by 21:45** |
| 21:45–22:30 | Buffer | Buffer | Hard deadline 22:30 |

### Kill switches

| When | Trigger | Action |
|---|---|---|
| **K1, 12:30** | No SaucerSwap testnet pool gives a usable quote for a 5–10 HBAR swap | Try other pairs from the token list until 13:00. Then either deploy a minimal pool or vault of your own on Hedera testnet (the prize allows "build your own protocol"), or run the one qualifying swap on mainnet with a few cents of HBAR. |
| **K2, 12:30** | The Bloxchain mint fails on Base Sepolia | Switch to an RPC provider that accepts sends of about 16.8M gas, and keep the mint a direct EOA call. Otherwise move to Optimism Sepolia. Never use Sepolia. |
| **K3, 15:00** | No COMPLETED allowed transfer on Bloxchain | If `flowReadiness` shows a single missing row, allow until 16:00. Otherwise, switch to Tachi only if the insurance key is already funded **and** the docs' Counter deploys before 15:30; in that case build the SpendGuard contract. If neither holds, drop the second bounty and put Person B on Hedera polish. |
| **K4, 15:00** | No autonomous swap yet | Cut the escalation flow and the dashboard. Person B joins Hedera once the minimal Bloxchain slice is done. |
| **K5, 17:00** | The scheduled co-signature isn't working | Replace it with Agent Kit's `RETURN_BYTES` mode, where the human signs the bytes, or with an HCS "proposal → approve" CLI ([Agent Kit README](https://github.com/hashgraph/hedera-agent-kit-js)). |
| **K6, 17:00** | x402 or ERC-8004 stretch not started | Don't start it. |
| **K7, 18:30** | Feature freeze | No new features, regardless of what is half-done. |

### The video in about 3.5 minutes

Plan the video in five segments:

| Time | Segment |
|---|---|
| 0:00–0:20 | **The problem.** The team owes 800 USDC in payroll on Friday and holds HBAR. |
| 0:20–1:20 | **A live cycle.** A bill is posted to HCS. The agent reads the Pyth price and shows its decision JSON with reasons. The decision hash lands on HCS. Quote probing runs, the swap executes, and the HashScan link appears. |
| 1:20–1:45 | **Escalation.** A large top-up appears as a pending scheduled transfer. The human signs and it executes. |
| 1:45–2:45 | **Bloxchain.** The roles on screen. Payroll COMPLETED on Basescan. The planted invoice makes the agent sign a transfer in another token, and it reverts on-chain with `TargetNotWhitelisted`, shown on the explorer next to the decoded error. Optionally, a PENDING payout that the owner cancels. |
| 2:45–3:30 | **Wrap-up.** Architecture, how decisions are made, what is mocked, and the single HCS audit log. |

That one recording also meets Bloxchain's "2–4 min demo showing one allowed and one rejected action enforced on-chain".

For the invoice scene, either let the model genuinely fall for the injected text, or label the run "red-team mode" in the video and README. Don't imply the LLM was fooled if it wasn't.

### Unverified items that could still sink you

These are not confirmed, and some could break the plan:
- **SaucerSwap testnet:** pool depth, and which stablecoin token ID the pools actually use.
- **Agent Kit plugin:** whether `hak-saucerswap-plugin` really works with v4 imports. Hedera's directory says yes; its npm README was not checked.
- **Scheduled swaps:** whether a swap (a contract call) can itself be a scheduled transaction is unconfirmed. The plan avoids this by scheduling only the treasury transfer, which Agent Kit supports ([HEDERAPLUGINS.md](https://github.com/hashgraph/hedera-agent-kit-js/blob/main/docs/HEDERAPLUGINS.md)).
- **Threshold accounts:** creating a threshold-key account through Agent Kit's account-creation tool is unconfirmed; use the SDK's `KeyList` directly.
- **Bloxchain held flow:** there is no public end-to-end example of the `executeWithTimeLock` flow, so the grants the agent role needs are unverified.
- **Bloxchain signing:** the docs disagree on `signMessage` versus EIP-712 signing. Use `MetaTransactionSigner` as the newest walkthrough says.
- **Hashio relay:** rate limits are unverified. Poll the Mirror Node instead.
- **Fallback pool:** whether Hedera judges treat a pool you deploy yourself as real DeFi is unknown.
- **Competition estimates:** they come only from public GitHub repos as of this morning; many teams keep repos private until they submit.

## Packages, addresses and endpoints for tonight

| Item | Value | Note |
|---|---|---|
| Agent Kit | `@hashgraph/hedera-agent-kit` 4.2.0 + `@hashgraph/hedera-agent-kit-langchain` 2.1.0 (or `-ai-sdk` 2.1.0), `@hiero-ledger/sdk` 2.91.0 ([npm](https://www.npmjs.com/package/@hashgraph/hedera-agent-kit)) | Don't mix with the v3 `hedera-agent-kit` 3.8.2; `HcsAuditTrailHook` gives you HCS logging |
| SaucerSwap tools | `hak-saucerswap-plugin` 2.1.x (listed as v4-compatible); the official `saucer-swap-plugin` 0.3.1 imports v3 | Or call Router V2 directly |
| SaucerSwap testnet | Router V2 `0.0.1414040` (EVM `0x…159398`), Router V1 `0.0.19264`, WHBAR **token** `0.0.15058` | The LLM must not guess token addresses (causes `POOL_NOT_FOUND`); hardcode an allowlist |
| USDC (x402 default) | Testnet `0.0.429274`, mainnet `0.0.456858`, 6 decimals ([x402 defaultAssets](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/src/defaultAssets.ts)) | Associate before use |
| Data | `hak-pyth-plugin` 0.3.0 (v4 imports); Mirror Node `https://testnet.mirrornode.hedera.com` | Units: tinybars for x402 and `msg.value`; display units for the SaucerSwap plugin |
| x402 (stretch) | `@x402/hedera`, `@x402/fetch`, `@x402/core` 2.33.0; Blocky402 testnet `https://api.testnet.blocky402.com` (fee payer `0.0.7162784`) ([x402 README](https://github.com/x402-foundation/x402/blob/main/typescript/packages/mechanisms/hedera/README.md)) | HBAR payments need `setSpendControls`; `payTo` must be a `0.0.x` ID, not an EVM address |
| Templates | `npx scaffold-hbar@latest -t x402-pay-per-use` (Node ≥22.23.4 <23) ([npm](https://www.npmjs.com/package/scaffold-hbar)) | Optional |
| ERC-8004 (stretch) | Hedera testnet IdentityRegistry `0x8004A818BFB912233c491871b3d84c89A494BD9e`, ReputationRegistry `0x8004B663056A597Dffe9eCcC1965A193B7388713`, chain 296 | About 1 h |
| Bloxchain packages | `@bloxchain/sdk@2.0.2`, `@bloxchain/contracts@2.0.0`, `viem ^2.49.4`, Node ≥18.20.5, ESM ([npm](https://registry.npmjs.org/@bloxchain%2Fsdk)) | Pin exact versions to meet the "latest public" rule |
| Bloxchain addresses (same on every network) | BasicFactory `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8`; BasicAccount template `0xcd82b509a099b69e612ebc8c20bbe9f900b17402`; EngineBlox `0x3500b5a7b73d691b32cec7bb7346dc16e78808a3` ([official addresses](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json)) | Use `resolveOfficialNetwork` and `getOfficialBasicMint` instead of hardcoding |
| Bloxchain network | Base Sepolia, chain 84532; mint ≈16.3M gas; send limit 16,777,216; time lock 1–90 days | The mint reverts `RestrictedOwner` unless `initialOwner == msg.sender`. Read the inner status with `waitForTransactionAndAssertInner`: "mined" is not "succeeded". |
| Bloxchain docs for Claude Code | `docs.bloxchain.app/llms.txt`; GitBook MCP `https://docs.bloxchain.app/~gitbook/mcp`; the "first governed action" walkthrough; the "five things" page | Follow these, not older examples |
| Bloxchain paperwork | Root `FEEDBACK.md`; form `forms.gle/DKkTisEkeEeh7nay7` | Say in the write-up that the form was submitted |
| Tachi (fallback only) | RPC `https://rpc-signet.tachibtc.com`; EVM chain ID `0x54434849`; explorer `signet.tachibtcscan.com`; `@tachibtc/tachi-sdk-ts` 0.3.0 + `@noble/curves viem solc`; `evmVersion: "cancun"`; 1M gas per transaction; faucet `faucet.tachibtc.com/signet`; Telegram `t.me/+hyoDQk1mUxxjMTgy` ([Tachi docs: EVM](https://docs.tachibtc.com/evm)) | Send transactions one at a time from one key; reverted transactions still cost sats |

## Conclusion

The two Hedera tracks differ less in prize money than in who controls qualification. Most Profitable hands that control to strangers. Smartest DeFi leaves it with your own code. For a team that asked for a stable project with 11 hours left, that settles the choice before any idea is compared.

The second lesson is about guardrails. At an event where spend caps and policy wallets are everywhere, the guardrail cannot be the product. It is the evidence. The product is the judgment: when to convert, how much, and when to wait. That is why the Runway Treasurer leads with runway math and treats the Bloxchain account and the Hedera threshold key as proof that its judgment is bounded.

The most useful single scene to build is "the model gets fooled, the chain says no", with a mined transaction to show for it. It is the one artifact that Hedera's guardrail extra points, Tachi's requirement and Bloxchain's requirement all ask for. Being honest about what each guard does not check, especially that Bloxchain's whitelist sees no amounts, is likely to score better with these sponsors than claiming more than the contracts enforce.
