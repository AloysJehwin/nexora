# Nexora

Nexora is an agent that runs paid user tests for products. It has its own Hedera account and does the full job by itself.

**Live demo:** https://nexora-ruddy-xi.vercel.app

Who uses it:

- **Builders** escrow a budget in HBAR.
- **Testers** apply with their own wallets, use the product for real, and write a report.
- **AI testers** are Claude Sonnet passes in a fixed role (first-time user, accessibility, trust and safety). They read the product's public pages as soon as a run opens.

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

> **Status:** live on Hedera testnet, and the end-to-end smoke test passes on-chain. The Bloxchain governed Account is live on Base Sepolia, and its allowed, rejected and time-locked actions have all run on-chain. See [Live on testnet](#live-on-testnet). Claude runs live: intake reviews, 3 AI tester passes and final reports. Still pending: an accepted human report with a payout, and any order from an outside builder. Every order so far was paid from a team wallet, so there is no outside revenue yet.

## Live on testnet

| What | ID | Link |
|---|---|---|
| Nexora agent account | `0.0.11758477` | [HashScan](https://hashscan.io/testnet/account/0.0.11758477) |
| Jobs topic (runs opened with rules, deliveries) | `0.0.11758482` | [HashScan](https://hashscan.io/testnet/topic/0.0.11758482) |
| Ledger topic (every ledger line, run P&L) | `0.0.11758483` | [HashScan](https://hashscan.io/testnet/topic/0.0.11758483) |
| Decisions topic (intake, screening, report decisions, refunds) | `0.0.11758484` | [HashScan](https://hashscan.io/testnet/topic/0.0.11758484) |

Internal smoke test (`scripts/smoke-test.ts`), paid from a team wallet listed in `TEAM_ACCOUNTS`, so none of it counts as revenue:

| Step | Evidence |
|---|---|
| Paid-engagement order refused before any money moved | `run.intake` on the decisions topic, reason `paid_engagement` |
| Escrow of 4 HBAR paid with the run's memo code | [escrow tx](https://hashscan.io/testnet/transaction/0.0.11758890@1796543617.172662233) |
| Payment detected on the Mirror Node, run opened, rules committed | `run.opened` with the rules sha256 on the jobs topic |
| Team wallet rejected by screening | `applicant.screened`, reason `team_wallet` |
| Run closed, report delivered on HFS | file `0.0.11758915` ([create tx](https://hashscan.io/testnet/transaction/0.0.11758477-1796543631-507181738)), `run.delivered` on the jobs topic |
| Unused escrow refunded to the payer | [refund tx](https://hashscan.io/testnet/transaction/0.0.11758477-1796543631-479963922), `refund.sent` and `ledger.refund` |

The agent's starting capital is 100 testnet HBAR from the Hedera faucet. It is booked as starting capital, not revenue, after a check on the Mirror Node.

### Bloxchain on Base Sepolia

Governed Account [`0x24677144ADbA1C27B6D2753ddD3FBa4e56545470`](https://sepolia.basescan.org/address/0x24677144ADbA1C27B6D2753ddD3FBa4e56545470), minted from the official BasicFactory. The payout and refund went to team test wallets, so this is an internal demo, not customer activity. Each event is also on the HCS decisions topic, at the sequence number shown.

| Step | Account decided | Tx | HCS |
|---|---|---|---|
| Account minted (owner, agent as Broadcaster, separate recovery, 1-day time lock) | minted | [0x49b7d959…](https://sepolia.basescan.org/tx/0x49b7d959edaf054e4a2aebd454b5e5c0f3f97be6640065d7010ff9f93875b840) | #5 |
| Guard batch: USDC is the only target for `transfer`; `approve` registered with no role grant | COMPLETED | [0x038d9d19…](https://sepolia.basescan.org/tx/0x038d9d199d8ff999a1887e818618b867cba93eb1509db18fbda0e3dc8d56be99) | #6 |
| Role batch: `PAYOUT_AGENT` created, agent added, narrow grants | COMPLETED | [0x41f93d15…](https://sepolia.basescan.org/tx/0x41f93d1526b77d77f85a66ddeee43e231ac0b0ffca9e5a6f83453dd0d041f4d3) | #7 |
| **Allowed:** agent pays 0.5 USDC to a tester | COMPLETED, USDC `Transfer` | [0xdc2a20e3…](https://sepolia.basescan.org/tx/0xdc2a20e3b31265852433a39936255ab42d1d395bb796632e93f39f6fed77d17b) | #8 |
| **Rejected:** agent tries to move WETH | reverted `TargetNotWhitelisted` | [0x33c1d01a…](https://sepolia.basescan.org/tx/0x33c1d01ad270825ec8db26c21450f982cf65cf26ee48cd12964d2689c9aba15a) | #9 |
| **Rejected:** agent tries `approve()` on USDC | reverted `NoPermission` | [0x65691c03…](https://sepolia.basescan.org/tx/0x65691c031e96dfdb1b6d08278435f6504c02a2b500669a418926f985a74f0e48) | #10 |
| Refund of 0.25 USDC requested, held by the time lock | PENDING | [0x876e20a6…](https://sepolia.basescan.org/tx/0x876e20a6c7767f83b2aae8fab403c3c4e67a6ec3fc342ca67fb352a5e186e3a6) | #11 |
| Owner cancels it | CANCELLED, nothing moved | [0x9886ee53…](https://sepolia.basescan.org/tx/0x9886ee53af17a75c64672debe6de03944b25bf7c9311361dabc4d51b0891e949) | #12 |
| Refund requested again | PENDING | [0xa90eb3b8…](https://sepolia.basescan.org/tx/0xa90eb3b8f81f0bf5844616cabfb764d9383e01f9a80e0262fa722d48f9a99a7b) | #13 |
| **Rejected:** owner approves before the release time | reverted `BeforeReleaseTime` | [0xda2fbcc2…](https://sepolia.basescan.org/tx/0xda2fbcc2b3acfb3d5dd052c10682b91610b55231a0ba62f61e3720d23027b4c6) | #14 |
| Owner signs the approval, agent submits it | COMPLETED, 0.25 USDC sent | [0x6e4f9d64…](https://sepolia.basescan.org/tx/0x6e4f9d64b1747424f5bf00eebc52e57ff6fe01231df4cf4a845d562bc64b3145) | #15 |

---

## Contents

- [Live on testnet](#live-on-testnet)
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
close: synthesize report ► HFS receipt (sha256) ────────────────────► HCS jobs
refund unused escrow ◄──── refund to original payer only
```

Pages in the app:

| Page | Purpose |
|---|---|
| `/` | What Nexora sells, the price list, live stats and the latest decisions |
| `/runs/new` | Order a run: product, target on Hedera, tasks, questions, number of testers, optional security review |
| `/runs/[id]` | Quote, payment instructions, committed rules, applicants, reports and their decisions, delivery and run P&L |
| `/runs/[id]/join` | Tester flow: apply, see the screening result, submit a report, watch the grade and payout arrive |
| `/runs/[id]/report` | The delivered report (its sha256 is on HCS and in an HFS receipt) |
| `/board` | Open runs testers can join |
| `/books` | Revenue, costs, margin, escrow liability, runway, adaptive state, and the full ledger with HCS links |
| `/guardrails` | The Bloxchain governed Account: who holds which role, the whitelist, and every allowed and rejected action with BaseScan and HCS links |
| `/business` | The revenue model and a unit-economics calculator |
| `/dashboard` | Orders, applicants, AI passes, margins and "Would builders pay again?" (sign in with `ADMIN_TOKEN` as operator or `VIEWER_TOKEN` read-only) |
| `/admin` | Operator actions: run a tick, approve an escalated payout, close a run (requires `ADMIN_TOKEN`) |

Machine interfaces:

| Endpoint | Purpose |
|---|---|
| `GET /api/runs` | List open runs |
| `POST /api/runs` | Create a run; returns the quote, payment instructions and a one-time `builder_key` (another agent can order a run this way). Each order gets a paid Claude intake review, so orders are capped at 12 per hour overall and 3 per visitor per 10 minutes (`INTAKE_MAX_PER_HOUR`, `INTAKE_MAX_PER_CLIENT`, `INTAKE_CLIENT_WINDOW_MIN`). Over the cap it returns 429 |
| `GET /api/runs/[id]` | Run status: what to pay, rules hash, progress, delivery and refund |
| `GET /api/runs/[id]/trail` | The run's live workflow: stages, background steps and where the money went |
| `POST /api/runs/[id]/apply` | Apply as a tester or reviewer with your own Hedera account (people or agents) |
| `POST /api/runs/[id]/reports` | Submit a report; grading and payout run after the response |
| `POST /api/runs/[id]/verdict` | After delivery, only the client that placed the order (its browser, or an API client with its `builder_key`) can answer "was it worth it?", once: rating 1-5 and would order again (`would_pay` yes / cheaper / no). Published to HCS `decisions` as `run.verdict` and shown on the dashboard |
| `GET /api/reports/[id]` | Public status of a submitted report |
| `POST /api/agent/tick` | Run one agent tick (Bearer `ADMIN_TOKEN`) |
| `POST /api/agent/close` | Close a run now: deliver, refund, post the P&L (Bearer `ADMIN_TOKEN`) |
| `POST /api/agent/book` | Book starting capital or team-wallet funding after a Mirror Node check (Bearer `ADMIN_TOKEN`) |
| `GET /.well-known/ucp` | Discovery manifest describing the service, prices and how to pay |

## Economic model

All prices are configurable in `.env.local`. The defaults:

| Item | Builder pays | Nexora pays out | Nexora keeps |
|---|---|---|---|
| Accepted tester report | 4 HBAR | 2.5 HBAR to the tester | **1.5 HBAR (37.5%)** |
| Accepted security review | 15 HBAR | 10 HBAR to the reviewer | **5 HBAR (33%)** |
| Delivered AI tester pass | 6 HBAR | no payout; Claude Sonnet inference of about $0.07 (~1.5 HBAR) | **about 4.5 HBAR** |
| Rejected report or failed AI pass | 0 | 0 | 0 (the escrow stays the builder's) |
| Unused slots | refunded at close | 0 | 0 |

Example: a 3-tester run with a security review costs 3 × 4 + 15 = **27 HBAR** in escrow. If 2 testers and the reviewer pass, Nexora recognizes 23 HBAR of revenue, pays out 15 HBAR, refunds 4 HBAR, and keeps an 8 HBAR gross margin. Inference cost and network fees come out of that margin.

**Books so far** (testnet, 6 Dec 2026, from `/books` and the HCS ledger): 6 orders. 2 were refused at intake and 4 were paid, all from team wallet `0.0.11758890`, so none of it is outside revenue. 30 HBAR of escrow came in, 12 HBAR was refunded, and 18 HBAR was recognized from 3 delivered AI passes. Costs were 67.46 HBAR: 25.21 HBAR of Claude inference ($1.25), 19.25 HBAR of network fees over 79 transactions, and 23 HBAR to fund team test accounts. **Net margin: −49.46 HBAR.** Most of the loss is set-up and lessons: the test accounts, the first two AI passes on Opus (20.5 HBAR together) and one full report stored on HFS (11.25 HBAR). No builder verdicts yet, because the verdict shipped after these runs.

### Accounting rules

The ledger is in `src/lib/agent/ledger.ts`.

- **Escrow is a liability, not revenue.** Each escrow payment is booked as an `escrow_in` line. It turns into revenue only when a report is accepted.
- **Revenue counts only on acceptance.** Each accepted report books a `revenue` line and a matching `cost` line for the payout, with the payout's transaction ID. A delivered AI pass books a `revenue` line. A failed pass is refunded at close.
- **Refunds go back to the original payer only.** `refundEscrow` refuses any other target and logs `refund.blocked` to HCS if one is ever attempted.
- **Inference is a real input cost.** Every Claude call is costed from token usage. It is mirrored into the ledger as HBAR at the network exchange rate from the Mirror Node (`HBAR_USD` is only a fallback), with a receipt hash of the request and response.
- **Network fees come from the Mirror Node.** The books page sums `charged_tx_fee` on every transaction the agent paid for, instead of estimating them.
- **Fixed costs are charged daily.** `FIXED_COST_PER_DAY_HBAR` stands for hosting and is used in the runway calculation.
- **Outside revenue is kept separate.** Payments from wallets listed in `TEAM_ACCOUNTS` are marked as internal and never counted as outside revenue. A transfer with memo `NEXORA-SEED` is booked as `seed` (starting capital), not revenue. Capital that arrives without a memo (the testnet faucet) is booked the same way through `POST /api/agent/book`, which first checks the transaction on the Mirror Node.
- **Team test wallets count against the margin.** HBAR the agent sends to a `TEAM_ACCOUNTS` wallet, for example to fund a test account, is booked as overhead, so it can't quietly leave the books.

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
            Hedera SDK (@hiero-ledger/sdk)   Mirror Node REST          Claude API (Opus + Sonnet 5.5)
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
| Audit log | 3 HCS topics: `jobs` (run opened with full rules and hash, run delivered), `decisions` (intake, screening, report decisions, AI passes, verdicts, refunds, notices, Bloxchain events), `ledger` (every ledger line and each run's P&L) |
| Deliverable | Markdown report served by the app; its sha256 published to HCS and written to a short HFS receipt. A whole report on HFS costs about 1.8 HBAR per KB on testnet (measured: 11.25 HBAR for 6.2 KB), more than a small run earns. The receipt costs about 1 HBAR |
| Payments in | Plain HBAR transfers with the run's payment code in the memo, detected on the Mirror Node, so payers need no special wallet |
| Payouts above the cap | Optional 2-of-2 treasury (agent key plus human key). Nexora creates a `ScheduleCreate`; a human co-signs it with `scripts/cosign.ts` |
| State | A JSON file (`data/nexora.json`) with serialized, atomic writes. HCS is the public record; the file is the agent's working memory |
| LLM | `claude-opus-5-5` through `@anthropic-ai/sdk` for intake, grading and the final report, structured outputs validated with zod, server-side fallback enabled, refusals handled. AI testers run on `claude-sonnet-5-5` (`AI_TESTER_MODEL`) with the server-side `web_fetch` tool, limited to the product's own domain and `AI_TESTER_MAX_PAGES` pages. Moving them from Opus to Sonnet cut a pass from $0.43–0.58 to about $0.07 |

## Decision logic

### 1. Intake: should Nexora take this order?

The code is in `src/lib/agent/grader.ts`.

1. **Cheap rules first.** Regexes catch circular revenue (tasks that make testers pay the builder) and paid engagement (likes, follows, reviews, votes). These orders are refused without an LLM call.
2. **Then Claude**, at low effort, decides `ok | circular_revenue | paid_engagement | harmful | unclear_task | no_product`. The order text is fenced as untrusted data.
3. The decision and reason code go to HCS `decisions` as `run.intake`. A refused order never shows payment instructions.
4. **Order cap.** Every intake review is a paid Claude call, so the agent takes at most 12 orders per hour overall and 3 per visitor per 10 minutes. Over the cap it refuses with HTTP 429 before calling Claude.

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

Runway in days = (account balance − open escrow liabilities) / `FIXED_COST_PER_DAY_HBAR`. The balance comes from the Mirror Node (the SDK's `AccountBalanceQuery` is retired), and the escrow still owed to open runs is subtracted so the agent never counts customer money as its own. The price rise for a run is part of the rules committed at open, so testers and builders see it before they join.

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
- **Review before settle:** a refund goes through the account's time-locked path. It waits as `PENDING` until the owner approves it after the time lock (at least 1 day) or cancels it. An early approval is refused on-chain with `BeforeReleaseTime`. By Bloxchain's design, an approval the owner signs (and the agent submits) is accepted before the release time: the owner's signature is the review. The live demo used that path to settle the refund the same day.

Network: Base Sepolia (84532). The account is minted from the official BasicFactory `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8` from `@bloxchain/contracts` 2.0.0 and `@bloxchain/sdk` 2.0.2. USDC is Circle's Base Sepolia token `0x036CbD53842c5426634e7929541eC2318f3dCF7e`.

Step-by-step scripts, expected output and explorer links are in [docs/bloxchain.md](docs/bloxchain.md). Each on-chain action is recorded in `data/bloxchain.json`. The agent's worker then posts it to the HCS `decisions` topic as a `bloxchain.event` message (`syncBloxchainToHcs` in `src/lib/agent/runs.ts`), so one Hedera audit log covers both chains. The `/guardrails` page shows the account, its roles, the whitelist and every event.

**Honest limit.** Bloxchain's guard checks the target contract and the function selector, not the amount or recipient. The per-payout USDC cap is enforced in Nexora's code (`BLOX_MAX_PAYOUT_USDC`), not by the account. One agent key both signs and submits payouts, for simplicity. A stolen agent key could therefore send USDC to any address, up to the account's balance. It could not touch any other token or action. Keep the account's USDC balance small, and leave large movements on the time-locked path.

## Provenance: where to check every claim

| Claim | Where to verify |
|---|---|
| Nexora has its own account that earns and spends | HashScan → agent account → transactions (escrow in, payouts out) |
| Who paid: outside or team | `/books` → "Who paid Nexora" (team wallets marked), and each `escrow_in` line's payer on HashScan. So far the only payer is team wallet `0.0.11758890` |
| Builders would pay again | `run.verdict` on HCS `decisions` (rating and yes / cheaper / no), and "Would builders pay again?" on `/dashboard` |
| Rules were fixed before testers applied | HCS `jobs` → `run.opened` message carries the full rules JSON and its sha256; its consensus timestamp precedes every application |
| Each payout followed policy | HCS `decisions` → `report.decided` with score, reason code and payout tx |
| The ledger is complete | HCS `ledger` → one message per ledger line, plus `run.pnl` at close |
| Inference was paid for | Ledger `cost` lines with `category: inference`, the token cost and a receipt hash |
| Network fees are real | `/books` sums `charged_tx_fee` from the Mirror Node for transactions the agent paid |
| The deliverable exists | HFS receipt file ID in `run.delivered` on HCS `jobs`, and the report's sha256 |
| Unused escrow went back | `refund.sent` on HCS `decisions`, and the transfer to the original payer on HashScan |
| Bloxchain allows and rejects on-chain | `/guardrails` and `docs/bloxchain.md` (BaseScan links), mirrored as `bloxchain.event` on HCS `decisions` |

## What is mocked or runs off-chain

| Part | Status |
|---|---|
| Grading and intake review | Off-chain (Claude API). Only the decision, score and receipt hash go on-chain |
| Agent working state | Local JSON file. HCS is the public record, but the file is not reconstructed from HCS on startup |
| AI testers | Off-chain Claude passes that only read the product's public pages. They cannot click, sign in or use a wallet, so they never prove on-chain use. A summary (persona, readiness, finding counts, model) goes to HCS as `ai_tester.report` |
| Inference cost | Measured from token usage and converted to HBAR at the Hedera network exchange rate (Mirror Node). The Claude bill itself is paid off-chain in USD |
| Fixed daily cost | A configured figure (`FIXED_COST_PER_DAY_HBAR`) standing for hosting, not an on-chain payment |
| USDC/HBAR rate for Base payouts | Hedera network exchange rate from the Mirror Node (fallback `HBAR_USD`), no market oracle |
| Builder verdict | Rating and answer go on HCS. The optional free-text note stays in the app |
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
- Paid intake reviews are capped (12 per hour, 3 per visitor per 10 minutes), so a flood of orders cannot run up the Claude bill.

**Untrusted input**
- Order text and tester reports are fenced in tagged blocks.
- The model is told they are data, and prompt-injection attempts are flagged and rejected by policy.
- Every LLM output is schema-validated and clamped. The LLM never chooses who gets paid or how much.

**Sybil resistance**
- Mirror Node screening checks account age, funding source and funding clusters, and excludes team and builder wallets.
- On-chain usage must be paid by the tester's own account.

**Operator actions**
- `/admin` and the `/api/agent/*` endpoints require `ADMIN_TOKEN`. They can only run a tick, approve an escalated payout, close a run, or book a capital movement that the Mirror Node confirms.
- `/dashboard` needs a sign-in: `ADMIN_TOKEN` for the operator, or `VIEWER_TOKEN` for a read-only viewer.
- Only the client that placed an order holds its builder key (stored as a hash), so only it can post that run's verdict.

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
pnpm tsx scripts/init-env.ts
```

`init-env.ts` creates `.env.local` from `.env.example` with mode 600 and generates every missing key into it. That covers the Hedera agent key, `ADMIN_TOKEN`, and the Bloxchain owner, agent and recovery keys. It prints only public addresses. Run it again at any time: it fills only what is missing.

### 1. Hedera agent account
1. Fund the printed **Hedera agent EVM alias** from the [testnet faucet](https://portal.hedera.com/faucet). Hedera creates the account on the first transfer.
2. Run `init-env.ts` again. It finds the new account on the Mirror Node and writes `NEXORA_ACCOUNT_ID`.
3. Create the three HCS topics. This also creates the optional 2-of-2 treasury if `HUMAN_PUBLIC_KEY` is set. The IDs are written into `.env.local`.
   ```bash
   pnpm tsx scripts/setup-hedera.ts
   ```

### 2. App and Claude
1. Set `ANTHROPIC_API_KEY`. Without it, grading falls back to a labelled heuristic and AI testers do not run.
2. Set `TEAM_ACCOUNTS` to every wallet the team controls, comma-separated. Test accounts made with `scripts/create-test-account.ts` are added automatically.

`NEXORA_MODEL` defaults to `claude-opus-5-5`, and `AI_TESTER_MODEL` to `claude-sonnet-5-5`.

### 3. Starting capital
Either send a transfer with memo `NEXORA-SEED`, or book the faucet deposit (verified on the Mirror Node):
```bash
curl -X POST localhost:3000/api/agent/book -H "authorization: Bearer $ADMIN_TOKEN" \
  -H 'content-type: application/json' -d '{"kind":"seed","txId":"<faucet tx id>"}'
```

### 4. Bloxchain on Base Sepolia (optional, for USDC payouts)
1. Send a little Base Sepolia ETH to the printed owner and agent addresses, and Circle test USDC to the owner.
2. Follow [docs/bloxchain.md](docs/bloxchain.md) to mint the governed Account, apply the policy and run the allowed and rejected demos. Then set `BLOX_ACCOUNT_ADDRESS`.

### 5. Run
```bash
pnpm dev
```
Open http://localhost:3000. The worker starts with the server: it scans for payments and processes reports every 10 seconds.

### 6. Smoke test (internal)
```bash
pnpm tsx scripts/create-test-account.ts BUILDER 20
pnpm tsx scripts/create-test-account.ts TESTER 3
pnpm tsx scripts/smoke-test.ts
```
The smoke test drives the running app against testnet. It covers an intake refusal, the escrow payment, payment detection, the rules on HCS, a screening rejection, the close, HFS delivery and the refund. Every payment comes from team wallets, so none of it counts as revenue.

### Configuration reference
See `.env.example` for every variable and its default:

- **Prices and payouts:** price per report, tester payout, review price, reviewer payout, AI tester price (6 HBAR per pass), model and page budget.
- **Order cap:** intake reviews per hour, per visitor, and the visitor window.
- **Policy thresholds:** payout cap, minimum score, cluster limit, duplicate threshold, run duration.
- **Adaptive thresholds:** warn and floor runway days, rejection-rate threshold, price step.

## What was verified

**Live on Hedera testnet** (see [Live on testnet](#live-on-testnet)): all 8 smoke-test checks pass. The HCS messages on all three topics were read back from the Mirror Node, and the books page shows real network fees, the escrow, the refund and a 36-day runway. Live testing found and fixed three bugs that offline tests could not:
- Oldest-first Mirror Node queries returned an empty first page, which broke the funding-source check.
- Transaction lookups returned a child record instead of the user's transaction.
- The SDK's retired `AccountBalanceQuery` silently disabled conservative mode and shutdown.

Done earlier without keys:

- `tsc --noEmit` passes for the whole project.
- **Browser preview:**
  - The home page, order form, run page with payment box, board, books and admin pages all render.
  - `POST /api/runs` returned an accepted run with quote 27 HBAR (3 × 4 + 15).
  - A paid-engagement order was refused by rules, with no LLM call.
- **Offline simulation** of the report path against a scratch data directory:
  - A copied report was rejected as `duplicate_report` (similarity 1.00).
  - A good report passed policy. Because the payout could not be sent without keys, it was escalated as `payout_failed`, and no revenue was booked.
  - The books show the escrow as a liability.

**Live on Base Sepolia** (see [Bloxchain on Base Sepolia](#bloxchain-on-base-sepolia)): mint, both policy batches, the allowed USDC payout, both rejections, and the refund request, cancel, early-approval refusal and signed approval all ran on-chain. Every script checked the Account's inner record, not just the receipt. All 11 events reached the HCS decisions topic once each (sequences 5 to 15, read back from the Mirror Node).

**Claude, live on testnet runs:** intake reviews, 3 AI tester passes (2 on Opus, 1 on Sonnet) and the final reports. Each call is costed into the ledger and each AI pass is on the HCS decisions topic as `ai_tester.report`.

Not yet run live: an accepted human report and its tester payout (needs an outside tester), and Claude grading of a human report.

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
                          ledger, pricing, similarity, worker, ai-testers, verdict,
                          intake-limit (order cap), fx (HBAR/USD rate)
    bloxchain/            governed Account core, escrow payouts, policy, results log
  instrumentation.ts      starts the worker on server boot
scripts/
  init-env.ts             generate missing keys into .env.local, resolve the agent account ID
  setup-hedera.ts         create HCS topics and the optional 2-of-2 treasury
  create-test-account.ts  team test accounts (added to TEAM_ACCOUNTS)
  smoke-test.ts           live end-to-end test against the running app
  cosign.ts               human co-signature for a scheduled treasury payout
  bloxchain/              deploy, configure, allowed payout, rejected actions, refund review
docs/bloxchain.md         Bloxchain walkthrough with explorer links
```

## AI usage and feedback

- [AI_USAGE.md](AI_USAGE.md) lists which parts were written with AI assistance, and how.
- [FEEDBACK.md](FEEDBACK.md) is our feedback on building with Bloxchain.
- [ ] Bloxchain Builder Feedback Form (forms.gle/DKkTisEkeEeh7nay7) submitted with this repo's URL and a link to FEEDBACK.md.

Reused open-source work: Next.js (create-next-app scaffold), the Hiero/Hedera SDK, the Anthropic SDK, viem, zod, Tailwind CSS, and `@bloxchain/sdk` / `@bloxchain/contracts`. Everything under `src/` and `scripts/` was written during the event.
