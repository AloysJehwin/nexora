# Nexora

Nexora is an agent that runs paid user tests for products. It has its own Hedera account and does the full job by itself.

Who uses it:

- **Builders** escrow a budget in HBAR.
- **Testers** apply with their own wallets, use the product for real, and write a report.

What Nexora does with a run:

1. Screens each applicant on the Hedera Mirror Node.
2. Checks that the tester really used the product on-chain.
3. Grades each report with Claude against a rubric committed before the run opened.
4. Pays the accepted testers from its own account.
5. Delivers a merged report to the builder on the Hedera File Service.
6. Refunds whatever escrow is left.

Every decision, payment and ledger line is published to Hedera Consensus Service topics, so anyone can audit the books on HashScan.

Testers who prefer USDC on Base Sepolia are paid from a **Bloxchain governed Account**. There, the agent's key can move only whitelisted USDC, and every other action is rejected on-chain.

Built for ETHGlobal Agentic Markets (Building from Scratch track):

- **Hedera: Most Profitable Agent**
- **ParticleCS: Best Governed Agentic App with Bloxchain Protocol**

> **Status:** the code is complete and typechecks. Every flow has been exercised offline (no keys); see [What was verified](#what-was-verified). The live Hedera, Claude and Base Sepolia flows need the keys listed under [Setup](#setup).

---

## Contents

- [Why someone pays for this](#why-someone-pays-for-this)
- [How a run works](#how-a-run-works)
- [Economic model](#economic-model)
- [Architecture](#architecture)
- [Decision logic](#decision-logic)
- [Adaptive behaviour](#adaptive-behaviour)
- [Bloxchain governed payouts](#bloxchain-governed-payouts)
- [Provenance: where to check every claim](#provenance-where-to-check-every-claim)
- [What is mocked or runs off-chain](#what-is-mocked-or-runs-off-chain)
- [Security note](#security-note)
- [Setup](#setup)
- [What was verified](#what-was-verified)
- [Project layout](#project-layout)
- [AI usage and feedback](#ai-usage-and-feedback)

---

## Why someone pays for this

People building in Web3 need real users to try a new dApp, contract or agent endpoint before launch. The usual ways to get them are weak:

- **Bounty boards** fill with bots and with one person running many wallets.
- **Paid-engagement schemes** buy likes, not feedback.
- **Hiring testers by hand** is slow, and the payments are hard to audit.

Nexora sells a finished deliverable: ranked bugs, UX themes and optional security findings, all from people who provably used the product. The builder pays only for reports that pass. Unused escrow comes back automatically.

Testers get paid quickly and transparently. The rules that decide their pay are fixed and hashed on HCS before the run opens.

## How a run works

```
Builder                    Nexora agent (own Hedera account)                      Testers
───────                    ──────────────────────────────────                     ───────
order a run ─────────────► quote + intake review (rules, then Claude)
                           refuse circular revenue / paid engagement ──► HCS decisions
pay escrow (memo NXR-…) ──► detect on Mirror Node, open run
                           commit rules JSON + sha256 ──────────────► HCS jobs
                                                       ◄──────────────── apply with account
                           screen on Mirror Node (age, funding, clusters, team wallets)
                                                       ◄──────────────── use product on-chain
                                                       ◄──────────────── submit report
                           verify on-chain usage (Mirror Node)
                           grade report (Claude, rubric committed at open)
                           policy decides: accept / reject / escalate
                           pay tester (HBAR, or USDC via Bloxchain) ──────────► payout
                           ledger lines ──────────────────────────────► HCS ledger
close: synthesize report ► store on HFS ─────────────────────────────► HCS jobs
refund unused escrow ◄──── refund to original payer only
```

Pages in the app:

| Page | Purpose |
|---|---|
| `/` | What Nexora sells, the price list, live stats and the latest decisions |
| `/runs/new` | Order a run: product, target on Hedera, tasks, questions, number of testers, optional security review |
| `/runs/[id]` | Quote, payment instructions, committed rules, applicants, reports and their decisions, delivery and run P&L |
| `/runs/[id]/join` | Tester flow: apply, see the screening result, submit a report, watch the grade and payout arrive |
| `/runs/[id]/report` | The delivered report (also stored on HFS) |
| `/board` | Open runs testers can join |
| `/books` | Revenue, costs, margin, escrow liability, runway, adaptive state, and the full ledger with HCS links |
| `/guardrails` | The Bloxchain governed Account: who holds which role, the whitelist, and every allowed and rejected action with BaseScan and HCS links |
| `/admin` | Operator actions: run a tick, approve an escalated payout, close a run (requires `ADMIN_TOKEN`) |

Machine interfaces:

| Endpoint | Purpose |
|---|---|
| `GET /api/runs` | List open runs |
| `POST /api/runs` | Create a run; returns the quote and payment instructions (another agent can order a run this way) |
| `GET /api/reports/[id]` | Public status of a submitted report |
| `POST /api/agent/tick` | Run one agent tick (Bearer `ADMIN_TOKEN`) |
| `GET /.well-known/ucp` | Discovery manifest describing the service, prices and how to pay |

## Economic model

All prices are configurable in `.env.local`. The defaults:

| Item | Builder pays | Nexora pays out | Nexora keeps |
|---|---|---|---|
| Accepted tester report | 4 HBAR | 2.5 HBAR to the tester | **1.5 HBAR (37.5%)** |
| Accepted security review | 15 HBAR | 10 HBAR to the reviewer | **5 HBAR (33%)** |
| Rejected report | 0 | 0 | 0 (the escrow stays the builder's) |
| Unused slots | refunded at close | 0 | 0 |

Example: a 3-tester run with a security review costs 3 × 4 + 15 = **27 HBAR** in escrow. If 2 testers and the reviewer pass, Nexora recognizes 23 HBAR of revenue, pays out 15 HBAR, refunds 4 HBAR, and keeps an 8 HBAR gross margin. Inference cost and network fees come out of that margin.

### Accounting rules

The ledger is in `src/lib/agent/ledger.ts`.

- **Escrow is a liability, not revenue.** Each escrow payment is booked as an `escrow_in` line. It turns into revenue only when a report is accepted.
- **Revenue counts only on acceptance.** Each accepted report books a `revenue` line and a matching `cost` line for the payout, with the payout's transaction ID.
- **Refunds go back to the original payer only.** `refundEscrow` refuses any other target and logs `refund.blocked` to HCS if one is ever attempted.
- **Inference is a real input cost.** Every Claude call is costed from token usage. It is mirrored into the ledger as HBAR at `HBAR_USD`, with a receipt hash of the request and response.
- **Network fees come from the Mirror Node.** The books page sums `charged_tx_fee` on every transaction the agent paid for, instead of estimating them.
- **Fixed costs are charged daily.** `FIXED_COST_PER_DAY_HBAR` stands for hosting and is used in the runway calculation.
- **Outside revenue is kept separate.** Payments from wallets listed in `TEAM_ACCOUNTS` are marked as internal and never counted as outside revenue. A one-time seed transfer with memo `NEXORA-SEED` is booked as `seed` (starting capital), not revenue.

The books page shows each figure next to its evidence: gross billings, recognized revenue, payouts, inference, network fees, net margin, open escrow, runway, and a "who paid Nexora" table of distinct outside payers.

### Why the margin is real

- Nexora never pays a tester before the work is verified and graded.
- It never books money it may have to refund.
- Both sides of every transfer are on HashScan.

The profit comes from the spread between the price per accepted report and the tester payout. That spread is fixed and published in the rules before any money moves.

## Architecture

**LLM proposes, deterministic policy decides, Hedera records.**

```
                 ┌────────────────────────── Next.js 16 app (App Router) ──────────────────────────┐
  Builders ─────►│ pages + Server Actions        API routes (/api/runs, /api/reports, /.well-known) │
  Testers  ─────►│                                                                                  │
  Agents   ─────►│  src/lib/agent/runs.ts   orchestration: intake, escrow scan, screening, grading, │
                 │                          payout, adaptation, close + refund                      │
                 │  src/lib/agent/policy.ts deterministic payout policy (no LLM)                    │
                 │  src/lib/agent/grader.ts Claude: intake review, rubric grading, final report    │
                 │  src/lib/agent/ledger.ts double-sided ledger, published line by line to HCS     │
                 │  src/lib/agent/worker.ts background tick every 10 s (instrumentation.ts)         │
                 └───────┬──────────────────────┬───────────────────────────┬───────────────────────┘
                         │                      │                           │
            Hedera SDK (@hiero-ledger/sdk)   Mirror Node REST          Claude API (Opus 5.5)
            HBAR transfers, HCS topics,      payments in, applicant    structured outputs (zod),
            HFS files, scheduled txs         history, usage checks,    untrusted text fenced
                                             fee reconciliation
                         │
            Bloxchain governed Account on Base Sepolia (viem + @bloxchain/sdk)
            USDC payouts by the PAYOUT_AGENT role; everything else rejected on-chain
```

| Concern | Choice |
|---|---|
| Agent identity and funds | One Hedera account (ECDSA) that receives escrow and pays testers |
| Audit log | 3 HCS topics: `jobs` (run opened with full rules and hash, run delivered), `decisions` (intake, screening, report decisions, refunds, notices), `ledger` (every ledger line and each run's P&L) |
| Deliverable | Markdown report on HFS (file create plus append for large files), sha256 published to HCS |
| Payments in | Plain HBAR transfers with the run's payment code in the memo, detected on the Mirror Node, so payers need no special wallet |
| Payouts above the cap | Optional 2-of-2 treasury (agent key plus human key). Nexora creates a `ScheduleCreate`; a human co-signs it with `scripts/cosign.ts` |
| State | A JSON file (`data/nexora.json`) with serialized, atomic writes. HCS is the public record; the file is the agent's working memory |
| LLM | `claude-opus-5-5` through `@anthropic-ai/sdk`, structured outputs validated with zod, server-side fallback enabled, refusals handled |

## Decision logic

### 1. Intake: should Nexora take this order?

The code is in `src/lib/agent/grader.ts`.

1. **Cheap rules first.** Regexes catch circular revenue (tasks that make testers pay the builder) and paid engagement (likes, follows, reviews, votes). These orders are refused without an LLM call.
2. **Then Claude**, at low effort, decides `ok | circular_revenue | paid_engagement | harmful | unclear_task | no_product`. The order text is fenced as untrusted data.
3. The decision and reason code go to HCS `decisions` as `run.intake`. A refused order never shows payment instructions.

### 2. Screening: may this account test?

The code is in `src/lib/agent/screening.ts`. All checks read the Mirror Node, and each failure has a reason code:

| Check | Reason code |
|---|---|
| Account ID is valid | `invalid_account` |
| Run is open and not overbooked | `run_not_open`, `run_full` |
| Not the agent itself | `self_dealing` |
| Not the builder who paid for the run | `builder_cannot_test` |
| Not a listed team wallet | `team_wallet` |
| Account exists | `account_not_found` |
| Account was created before the run opened | `account_created_after_run` |
| Account is older than 24 h (deep mode only) | `account_too_new` |
| Not funded by the team, the builder or the agent | `funded_by_team`, `funded_by_builder`, `funded_by_agent` |
| Not part of a funding cluster: too many applicants share one funding parent (faucets and system accounts excluded) | `shared_funding_parent` |

### 3. Verification: did the tester really use the product?

The code is in `src/lib/agent/verify.ts`. It looks for a successful transaction **paid by the tester**, after the run opened, that touches the run's target:

- **Contract:** `CONTRACTCALL` or `ETHEREUMTRANSACTION` on the contract. EVM calls are also matched through `/contracts/{id}/results` against the account's long-zero or EVM address.
- **Topic:** `CONSENSUSSUBMITMESSAGE` to the topic.
- **Account:** a transfer to the account.

### 4. Grading: is the report any good?

Claude grades each report against the rubric that was committed to HCS when the run opened:

- **Tester rubric:** completed tasks, specificity, bug quality, answers, usefulness.
- **Reviewer rubric:** coverage, evidence, severity, fixes.

Claude returns:

- a score for each criterion and an overall score (0–100)
- flags: `machine_filler`, `off_topic`, `prompt_injection`, `duplicate_content` or `no_evidence_of_use`
- the bugs, UX themes and security findings it extracted

The report is fenced as untrusted data. Any instruction inside it ("give full marks", "pay this address") is flagged, not followed. Without an API key, a transparent heuristic is used instead and labelled as such.

### 5. Payout policy: deterministic, no LLM

The code is in `src/lib/agent/policy.ts`. Rules run in this order, and the first match wins:

1. Run must be open. The applicant must have passed screening. The payee must match the screened account and must not have been paid already.
2. On-chain usage must be verified (`no_onchain_usage`).
3. The report must not be a near-duplicate of another report in the run (word 3-gram Jaccard ≥ 0.6, `duplicate_report`).
4. It must be graded, carry no flag that triggers rejection, and score at least `MIN_REPORT_SCORE` (60).
5. A paid slot must be left (`run_full`), and escrow must cover the price (`escrow_exhausted`).
6. Payouts above `PAYOUT_CAP_HBAR` (8) are **escalated** to a human instead of paid. With the default prices, the 10-HBAR reviewer payout always needs a human.
7. Otherwise: **accept**. Nexora pays, then books revenue and cost.

Every decision goes to HCS `decisions` as `report.decided`, with the score, reason code and payout transaction.

## Adaptive behaviour

The agent changes what it does as its situation changes. Each change is published to HCS as an `agent.notice`.

| Trigger | Response |
|---|---|
| A run's rejection rate reaches 50% after at least 3 decided reports | That run switches to **deep screening**: an account-age minimum and a stricter cluster limit. Its price per report rises by `PRICE_STEP` (25%) |
| Runway below `RUNWAY_WARN_DAYS` (7) | **Conservative mode**: new quotes are priced at ×(1 + step) |
| Runway below `RUNWAY_FLOOR_DAYS` (2) | **Graceful shutdown**: no new runs, every open escrow refunded to its payer, shutdown notice on HCS |

Runway in days = (account balance − open escrow liabilities) / `FIXED_COST_PER_DAY_HBAR`. The balance comes from `AccountBalanceQuery`, and the escrow still owed to open runs is subtracted so the agent never counts customer money as its own. The price rise for a run is part of the rules committed at open, so testers and builders see it before they join.

## Bloxchain governed payouts

Testers can pick **USDC on Base Sepolia** as their payout rail. Those payouts come from a Bloxchain governed Account. Authority is split between roles:

| Role | Holder | Can do |
|---|---|---|
| Owner | the human operator | configure the account's policy and recover it |
| Broadcaster | the Nexora agent wallet | submit meta-transactions |
| Recovery | a separate address | recover ownership |
| `PAYOUT_AGENT` (custom) | the Nexora agent wallet, max 1 | `transfer(address,uint256)` on **USDC only** |

Allowed and rejected actions, enforced on-chain:

- **Allowed:** the agent pays an accepted tester in USDC. This is the same call `processReport` makes for Base-rail payouts (`src/lib/bloxchain/escrow.ts`, `payTesterEvm`).
- **Rejected (target):** the agent tries to move WETH, which is not whitelisted. The account reverts with `TargetNotWhitelisted`.
- **Rejected (selector):** the agent tries `approve` on USDC. No role holds that action, so the account reverts with `NoPermission`.
- **Review before settle:** a refund goes through the account's time-locked path. It waits as `PENDING` until the owner approves it after the time lock (at least 1 day) or cancels it. An early approval is refused on-chain with `BeforeReleaseTime`.

Network: Base Sepolia (84532). The account is minted from the official BasicFactory `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8` from `@bloxchain/contracts` 2.0.0 and `@bloxchain/sdk` 2.0.2. USDC is Circle's Base Sepolia token `0x036CbD53842c5426634e7929541eC2318f3dCF7e`.

Step-by-step scripts, expected output and explorer links are in [docs/bloxchain.md](docs/bloxchain.md). Each on-chain action is recorded in `data/bloxchain.json`. The agent's worker then posts it to the HCS `decisions` topic as a `bloxchain.event` message (`syncBloxchainToHcs` in `src/lib/agent/runs.ts`), so one Hedera audit log covers both chains. The `/guardrails` page shows the account, its roles, the whitelist and every event.

**Honest limit.** Bloxchain's guard checks the target contract and the function selector, not the amount or recipient. The per-payout USDC cap is enforced in Nexora's code (`BLOX_MAX_PAYOUT_USDC`), not by the account. One agent key both signs and submits payouts, for simplicity. A stolen agent key could therefore send USDC to any address, up to the account's balance. It could not touch any other token or action. Keep the account's USDC balance small, and leave large movements on the time-locked path.

## Provenance: where to check every claim

| Claim | Where to verify |
|---|---|
| Nexora has its own account that earns and spends | HashScan → agent account → transactions (escrow in, payouts out) |
| Revenue comes from outside counterparties | `/books` → "Who paid Nexora" (team wallets marked), and each `escrow_in` line's payer on HashScan |
| Rules were fixed before testers applied | HCS `jobs` → `run.opened` message carries the full rules JSON and its sha256; its consensus timestamp precedes every application |
| Each payout followed policy | HCS `decisions` → `report.decided` with score, reason code and payout tx |
| The ledger is complete | HCS `ledger` → one message per ledger line, plus `run.pnl` at close |
| Inference was paid for | Ledger `cost` lines with `category: inference`, the token cost and a receipt hash |
| Network fees are real | `/books` sums `charged_tx_fee` from the Mirror Node for transactions the agent paid |
| The deliverable exists | HFS file ID in `run.delivered` on HCS `jobs`, and its sha256 |
| Unused escrow went back | `refund.sent` on HCS `decisions`, and the transfer to the original payer on HashScan |
| Bloxchain allows and rejects on-chain | `/guardrails` and `docs/bloxchain.md` (BaseScan links), mirrored as `bloxchain.event` on HCS `decisions` |

## What is mocked or runs off-chain

| Part | Status |
|---|---|
| Grading and intake review | Off-chain (Claude API). Only the decision, score and receipt hash go on-chain |
| Agent working state | Local JSON file. HCS is the public record, but the file is not reconstructed from HCS on startup |
| Inference cost | Measured from token usage and converted to HBAR at a fixed `HBAR_USD` rate, not paid in HBAR |
| Fixed daily cost | A configured figure (`FIXED_COST_PER_DAY_HBAR`) standing for hosting, not an on-chain payment |
| USDC/HBAR rate for Base payouts | Fixed `HBAR_USD`, no oracle |
| Without `ANTHROPIC_API_KEY` | A heuristic grader is used and labelled `heuristic` in every grade |
| Without Hedera keys | The app runs read-only. Payouts fail closed and are escalated, never booked |
| Bloxchain per-payout cap | Enforced in code, not by the account (see the honest limit above) |

## Security note

**Key custody**
- Keys are read only from environment variables in `src/lib/config.ts` and are never logged or rendered.
- The Hedera agent key lives server-side. The optional 2-of-2 treasury needs a separate human key for payouts above the cap.
- On Base Sepolia, Owner, Broadcaster/agent and Recovery are three different keys.

**Spending controls**
- Payouts happen only after deterministic policy accepts.
- There is a per-payout cap with human escalation, and one payout per payee per run.
- Escrow is checked before every payout. Refunds go only to the original payer.
- On Base, the agent can move only USDC, enforced on-chain.

**Untrusted input**
- Order text and tester reports are fenced in tagged blocks.
- The model is told they are data, and prompt-injection attempts are flagged and rejected by policy.
- Every LLM output is schema-validated and clamped. The LLM never chooses who gets paid or how much.

**Sybil resistance**
- Mirror Node screening checks account age, funding source and funding clusters, and excludes team and builder wallets.
- On-chain usage must be paid by the tester's own account.

**Operator actions**
- `/admin` and `POST /api/agent/tick` require `ADMIN_TOKEN`. They can only run a tick, approve an escalated payout, or close a run.

**Trusted services**
- Hedera Mirror Node (public REST), the Anthropic API, a Base Sepolia RPC, HashScan and BaseScan (display only).

**Known limitations**
- Single-process JSON state, so it is not built for many servers at once.
- A determined tester with an old, independently funded account can still pass screening. The protections are the grading bar and the one-payout-per-account rule.
- Revenue is testnet HBAR unless deployed to mainnet.

## Setup

Requirements: Node 20+, pnpm.

```bash
pnpm install
cp .env.example .env.local
```

### 1. Hedera agent account
1. Create an **ECDSA** testnet account at [portal.hedera.com](https://portal.hedera.com).
2. Put `NEXORA_ACCOUNT_ID` and `NEXORA_PRIVATE_KEY` in `.env.local`.
3. Create the three HCS topics (and, optionally, the 2-of-2 treasury if `HUMAN_PUBLIC_KEY` is set):
   ```bash
   pnpm tsx scripts/setup-hedera.ts
   ```
4. Paste the printed `NEXORA_TOPIC_*` (and `NEXORA_TREASURY_ACCOUNT_ID`) lines into `.env.local`.

### 2. App and Claude
1. Set `ANTHROPIC_API_KEY`.
2. Set `ADMIN_TOKEN` to a long random string.
3. Set `TEAM_ACCOUNTS` to every wallet the team controls, comma-separated.

`NEXORA_MODEL` defaults to `claude-opus-5-5`.

### 3. Starting capital (optional)
Send one transfer to the agent account with memo `NEXORA-SEED`. It is booked as starting capital, not revenue.

### 4. Bloxchain on Base Sepolia (optional, for USDC payouts)
1. Get Base Sepolia ETH and Circle test USDC.
2. Set `BASE_SEPOLIA_RPC_URL`, `BLOX_OWNER_PRIVATE_KEY`, `BLOX_AGENT_PRIVATE_KEY` and `BLOX_RECOVERY_ADDRESS`.
3. Follow [docs/bloxchain.md](docs/bloxchain.md) to deploy the governed Account, apply the policy and run the allowed and rejected demos. Then set `BLOX_ACCOUNT_ADDRESS`.

### 5. Run
```bash
pnpm dev
```
Open http://localhost:3000. The worker starts with the server: it scans for payments and processes reports every 10 seconds.

### Configuration reference
See `.env.example` for every variable and its default:

- **Prices and payouts:** price per report, tester payout, review price, reviewer payout.
- **Policy thresholds:** payout cap, minimum score, cluster limit, duplicate threshold, run duration.
- **Adaptive thresholds:** warn and floor runway days, rejection-rate threshold, price step.

## What was verified

Done without keys:

- `tsc --noEmit` passes for the whole project.
- **Browser preview:**
  - The home page, order form, run page with payment box, board, books and admin pages all render.
  - `POST /api/runs` returned an accepted run with quote 27 HBAR (3 × 4 + 15).
  - A paid-engagement order was refused by rules, with no LLM call.
- **Offline simulation** of the report path against a scratch data directory:
  - A copied report was rejected as `duplicate_report` (similarity 1.00).
  - A good report passed policy. Because the payout could not be sent without keys, it was escalated as `payout_failed`, and no revenue was booked.
  - The books show the escrow as a liability.

Needs keys (not yet run live): HBAR payments in and out, HCS publishing, HFS delivery, Claude grading, and the Bloxchain transactions.

## Project layout

```
src/
  app/                    pages, Server Actions (actions.ts), API routes, /.well-known/ucp
  components/             UI pieces (tx/account/HCS links, badges, auto-refresh, markdown)
  lib/
    config.ts             env schema (zod) and helpers
    store.ts              JSON state with a write mutex and atomic writes
    types.ts, money.ts    domain types, tinybar helpers
    view.ts               read-side snapshots for pages (cached network reads)
    hedera/               client, HCS publish, HBAR transfer + scheduled payout, HFS, Mirror Node
    agent/                runs (orchestration), screening, verify, grader, llm, policy,
                          ledger, pricing, similarity, worker
    bloxchain/            governed Account core, escrow payouts, policy, results log
  instrumentation.ts      starts the worker on server boot
scripts/
  setup-hedera.ts         create HCS topics and the optional 2-of-2 treasury
  cosign.ts               human co-signature for a scheduled treasury payout
  bloxchain/              deploy, configure, allowed payout, rejected actions, refund review
docs/bloxchain.md         Bloxchain walkthrough with explorer links
```

## AI usage and feedback

- [AI_USAGE.md](AI_USAGE.md) lists which parts were written with AI assistance, and how.
- [FEEDBACK.md](FEEDBACK.md) is our feedback on building with Bloxchain.
- [ ] Bloxchain Builder Feedback Form (forms.gle/DKkTisEkeEeh7nay7) submitted with this repo's URL and a link to FEEDBACK.md.

Reused open-source work: Next.js (create-next-app scaffold), the Hiero/Hedera SDK, the Anthropic SDK, viem, zod, Tailwind CSS, and `@bloxchain/sdk` / `@bloxchain/contracts`. Everything under `src/` and `scripts/` was written during the event.
