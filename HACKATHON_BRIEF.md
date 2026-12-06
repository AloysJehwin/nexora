# ETHGlobal Agentic Markets: Target Prize Brief

Source: ethglobal.com/events/agenticmarkets (prizes, info/details, dashboard), read 2026-12-06.

## Event basics

| Item | Detail |
|---|---|
| Format | Async online hackathon, Dec 3–10, 2026 |
| **Submission deadline** | **Sun Dec 6, 12:00 pm EST = 10:30 pm IST.** Late submissions are not accepted. |
| Team size | 1–5 |
| Total prize pool | $50,000 (Hedera $15k, Uniswap $5k, ENS $5k, Tachi $1,750, ParticleCS $1,750, plus finalist prizes) |
| Partner prize limit | Pick **up to 3 partners** at submission. All tracks from one partner count as 1 pick. Hedera + Tachi + ParticleCS uses all 3 picks. |
| Your dashboard status | Confirmed to attend. **No track selected, no team, no project created yet.** |

### Choose a track first (dashboard → "Select your track")
- **Building from Scratch**: all code is written during the event. Most Hedera, Tachi and ParticleCS prizes are listed without a track restriction.
- **Continuity Track**: extend an existing project. "You will only be eligible for the prizes from the track you select." Hedera's "Built on Hedera" ($1k) is **Continuity-only**.
- All team members must be on the same track as the project.
- Recommendation for a new idea with an empty repo: **Building from Scratch**. That opens $14k of Hedera prizes (versus $1k) plus Tachi and ParticleCS.

---

## 1. Hedera: $15,000 (3 tracks)

### 💰 Most Profitable Agent: $7,000
1st $4,000 · 2nd $2,000 · 3rd $1,000

Build an agent on Hedera that pays its own way. It earns from real counterparties, pays for its own inference, data and compute, and keeps running without being topped up. "The agent with the healthiest books wins."

Ideas: service agent selling inference, research or data behind x402 · subcontracting agent hiring other agents and keeping the margin · market agent making markets in HTS tokens and earning the spread · adaptive agent that changes prices or spending, or shuts down gracefully, as its balance changes.

**Must have:**
- An agent with **its own Hedera account** that both earns and spends: at least 1 payment received for work and at least 1 payment for its own inputs.
- A **revenue and cost ledger** for the demo period, with transactions viewable on **HashScan**.
- Revenue from **counterparties other than the builder**. Payments from your own wallets don't count.
- A public GitHub repo with a README covering setup, architecture and the **economic model**.
- A demo video of 5 min or less showing the agent earning and spending.

**Extra points:** mainnet with real revenue (however small) · earning from other teams' agents · ledger published on **HCS** · discoverable via **UCP** or a directory · on-chain identity via **ERC-8004 or HCS-14**.

Resources: Hedera Agent Kit (github.com/hashgraph/hedera-agent-kit-js) · Blocky402 x402 facilitator (blocky402.com) · Scaffold HBAR (docs.hedera.com/solutions/tools/scaffold-hbar) · Hedera Skills (github.com/hedera-dev/hedera-skills) · docs.hedera.com · hedera.com/discord

### 🧠 Smartest DeFi Agent: $7,000
1st $4,000 · 2nd $2,000 · 3rd $1,000

An AI agent that makes its own decisions on Hedera DeFi. Judged on **how smart and useful the agent is, not profit.** Build your own protocol, plug into an existing one, or start from a template.

Ideas: news trader on a prediction market (YES/NO) · liquidation guardian that tops up collateral · smart DCA sized by price and volatility · order manager for limit orders on **SaucerSwap** · treasury agent that proposes moves for a multisig and executes them once signed.

**Must have:**
- An AI agent that **decides on and executes at least 1 DeFi action** on Hedera testnet or mainnet (trade, order, deposit, repayment or vote).
- A public GitHub repo with a README covering setup, architecture and **how the agent makes decisions**.
- A demo video of 5 min or less showing the agent deciding and acting.

**Extra points:** reacts to live data (oracle prices, news, onchain events) · guardrails such as spend limits or human approval for big moves · decision audit trail on **HCS** · multiple agents coordinating or competing · pays for its own data via **x402** · **ERC-8004 / HCS-14** identity.

### ♻️ Built on Hedera: $1,000 (Continuity Track only)
Split evenly between all qualifying projects. Only for a project already built on Hedera at an earlier hackathon or elsewhere. It needs substantive new work, a README separating old from new, and a demo of 5 min or less. **Not available on the Scratch track.**

> One project can win in both "Most Profitable" and "Smartest DeFi". They count as a single partner pick.

---

## 2. Tachi: $1,750 (1 track)

### 🤖 Best Agentic App on Bitcoin with Tachi: $1,750
1st $1,000 · 2nd $500 · 3rd $250

Tachi is an agentic execution layer for Bitcoin: EVM smart contracts on native BTC through SatVM, with no bridges or wrappers. Build EVM apps on Bitcoin where AI agents discover services, transact, and act with verifiable safeguards. You must **deploy a smart contract on Tachi on Bitcoin Signet and show a working end-to-end flow.**

Inspirations:
- **A2A payments (x402 on Tachi)**: an agent pays another agent or API for a service (for example a BTC risk signal). It gets an HTTP 402, pays with a test ERC-20 and receives the response. Stretch: spending limits, receipts, usage-based billing.
- **Discover & hire agents (ERC-8004)**: a marketplace where you register 2 agents, discover one by capability, invoke it and record feedback. Stretch: ERC-8183-style test-token escrow with an evaluator.
- **Guarded agentic DeFi**: an agent proposes a rebalance and a Tachi contract rejects actions outside the user's limits or allowed targets. **Show one allowed and one rejected action.** Stretch: verifiable model outputs (zkML optional).

**Must have:**
- A public repo with setup instructions, plus a short demo video of the full flow.
- **Contract address(es) on Tachi Signet** with links to successful transactions on **signet.tachibtcscan.com**.
- A README section on what the agent does autonomously, where Tachi is used, and **what is mocked or runs offchain**.
- A short **security note** covering key custody, spending controls, trusted services and known limitations.

Resources: docs.tachibtc.com/evm · Remix on Tachi (remix.tachibtc.com) · Tachi MCP (mcp-signet.tachibtc.com) · Signet faucet (faucet.tachibtc.com/signet) · npm @tachibtc · explorer signet.tachibtcscan.com · TAURUS Vault (vault.tachibtc.com) · Telegram t.me/+hyoDQk1mUxxjMTgy

---

## 3. ParticleCS (Bloxchain Protocol): $1,750 (1 track)

### 🛡️ Best Governed Agentic App with Bloxchain Protocol: $1,750
1st $1,000 · 2nd $500 · 3rd $250

Bloxchain provides programmable governed smart accounts with on-chain guardrails: who may act, which contracts and actions are allowed, and what must wait for review before settlement. Build an agentic app where agents, automated systems or humans **share authority under on-chain guardrails**. The aim is to go beyond one bot holding one key, or off-chain checks that can be bypassed.

Directions: multi-actor accounts (split permissions so no single key has unchecked control) · coordinated account fleets · review-before-settle flows (routine operations run automatically, sensitive ones wait for approval or cancellation) · composable stacks (guardrails plus DeFi, agent identity and payment rails). Extending the Account contract is optional.

**Must have:**
- Use the latest public **@bloxchain/contracts** and **@bloxchain/sdk** with the **current official deployment addresses**.
- Deploy on an **officially supported network** with at least 1 governed Account.
- A public GitHub repo (setup, architecture, explorer and tx links) plus a **2–4 min demo showing one allowed and one rejected action enforced on-chain**.
- A **root-level `FEEDBACK.md`**, the **Bloxchain Builder Feedback Form** completed (forms.gle/DKkTisEkeEeh7nay7) with the repo URL and FEEDBACK.md link, and a note in the write-up that the form was submitted.

⚠️ **Supported networks (official-deployed-addresses.json, updated 2026-12-02):** Sepolia, Base Sepolia, Optimism Sepolia, Arbitrum Sepolia, Arc testnet, Robinhood testnet, and Ethereum, Base, Arbitrum, Optimism, Polygon, BSC, Avalanche, Arc, Robinhood and Monad mainnets. **Hedera and Tachi are not on the list**, so the Bloxchain account must live on one of these chains (Base Sepolia or Sepolia is the easiest).

Resources: docs.bloxchain.app/developers · github.com/PracticalParticle/Bloxchain-Protocol · npm @bloxchain/sdk and @bloxchain/contracts · bloxchain.app

---

## Overlap across all three sponsors

| Theme | Hedera | Tachi | ParticleCS |
|---|---|---|---|
| Guardrails / spend limits | extra points | allowed + rejected action | **core requirement** (allowed + rejected on-chain) |
| x402 agent payments | extra points / core idea | inspiration #1 | composable stack |
| ERC-8004 agent identity | extra points | inspiration #2 | composable stack |
| Audit trail | HCS (extra points) | tx links on Signet | explorer / tx links |

One project can meet all three: an agent economy on Hedera, a guarded contract on Tachi Signet, and a Bloxchain governed account on Base Sepolia or Sepolia that holds the treasury. **Every track needs both an "allowed" and a "rejected" action in the demo.**

---

## ETHGlobal submission rules (all tracks)

- **Demo video: 2–4 min** (upload fails outside that range). This also meets Hedera's "5 min or less". At least 720p, no phone recording, no sped-up footage, **no AI voiceover or TTS**, no music-with-captions instead of talking.
- **Version control:** commit often. "Large single commits or missing histories may be disqualified."
- **AI tools are allowed but must be attributed:** document which files or parts were AI-generated. Include spec, prompt and planning files if you use spec-driven tools. A project made entirely by AI may be ineligible for partner or finalist prizes.
- Open-source libraries and starters are fine. Mark clearly what is new and what is reused.
- Submit on the Hacker Dashboard: title, description, repo, video, and up to 3 partner prizes. Each partner asks how you used their tech and for feedback.
- Submission options: **Finalist + Partner Prizes** (live 4-min demo + 3-min Q&A if picked) or **Partner Prizes only**.
- Judging criteria: Technicality · Originality · Practicality · Usability (UI/UX/DX) · WOW factor.
- Finalists (top 10 teams), per person: solo 250 USDC · 2 people 250 USDC + 250 travel · 3–5 people 1,000 USDC + 500 travel. Plus a hoodie, $828 off ETHGlobal Plus and $10k AWS credits.

## Submission checklist
- [ ] Select **Building from Scratch** track on dashboard (all teammates)
- [ ] Create team and project on dashboard
- [ ] Hedera account for the agent, with earn + spend txs on HashScan and revenue from a non-builder counterparty
- [ ] Hedera DeFi action executed by the agent (testnet OK)
- [ ] Revenue/cost ledger (ideally on HCS)
- [ ] Tachi Signet contract deployed, with tx links from signet.tachibtcscan.com
- [ ] Bloxchain governed Account on a supported network, with an allowed and a rejected tx
- [ ] README: setup, architecture, economic model, agent decision logic, what is mocked/offchain, security note, AI-usage attribution
- [ ] Root `FEEDBACK.md` + Bloxchain feedback form submitted
- [ ] 2–4 min demo video (≥720p, real voice)
- [ ] Submit before 10:30 pm IST and select Hedera, Tachi and ParticleCS
