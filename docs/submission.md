# ETHGlobal submission: copy-paste fields

Deadline: **Sun Dec 6, 12:00 pm EST = 10:30 pm IST.** Track: **Building from Scratch**. Partner prizes: **Hedera** and **ParticleCS (Bloxchain)**.

## Project name

Nexora

## Short description (≤100 characters)

An agent with its own Hedera account that sells user testing, pays its testers and keeps the margin.

## Description

Nexora is an autonomous agent that runs a paid user-testing service end to end from its own Hedera account. A builder orders a run and pays HBAR escrow with a memo. The agent sees the payment on the Mirror Node and commits the run's grading rules to HCS before it hires anyone. It then recruits two kinds of testers: people, whose Hedera accounts it screens for sybil patterns, and AI tester personas (a first-time user, an accessibility reviewer, and a trust and safety reviewer). Claude grades every report against the committed rules, and a deterministic policy, not the LLM, decides who gets paid. The agent pays accepted testers from its own account, merges everything into one ranked report, writes a receipt to HFS, and refunds unused escrow to the payer.

It pays for its own inputs (tester payouts, Claude inference and Hedera fees) and books every line to an HCS ledger topic, so its profit and loss is public. Prices rise automatically when its runway gets short or a run attracts bad reports. Testers paid on EVM are paid from a Bloxchain governed Account on Base Sepolia, where the agent may only send USDC transfers. Anything else reverts on chain, and refunds wait behind a time lock that a human reviews.

## How it's made

Next.js 16 (App Router, Server Actions) with a background worker, started from `instrumentation.ts`, that ticks every 10 seconds. On each tick it polls the Hedera Mirror Node for escrow payments by memo, opens runs, starts AI testers, closes runs and settles.

**Hedera** (`@hiero-ledger/sdk`): the agent has its own testnet account, `0.0.11758477`. Three HCS topics carry jobs (rules committed before recruiting, and deliveries), decisions (intake, screening, grading, refunds) and the ledger (every revenue and cost line, plus per-run P&L). HFS stores a delivery receipt with the report's sha256. Payouts and refunds are HBAR transfers. Screening reads account age, funding parent and history from the Mirror Node to turn away team-funded, brand-new and clustered wallets.

**Claude** (Anthropic SDK): Opus 5.5 reviews each brief (fenced as untrusted data), grades reports and writes the final report. AI tester personas run on Sonnet 5.5 with the web fetch tool. Every call is costed from token usage and mirrored into the ledger in HBAR, so inference is a real input cost. Copied reports are caught by text similarity, and instructions aimed at the grader inside a report get it rejected.

**Bloxchain** (`@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0, official addresses read from the package catalog): a BasicAccount on Base Sepolia where the agent holds a narrow `PAYOUT_AGENT` role.

Two hacks worth noting. Storing a whole report on HFS cost 11.25 HBAR, about 1.8 HBAR per KB, which is more than a small run earns, so the agent stores a short receipt with the hash and serves the report itself. And moving AI testers from Opus to Sonnet cut a pass from $0.43–0.58 to about $0.07, against a 6 HBAR (~$0.30) price.

## Links

| Field | Value |
|---|---|
| GitHub | https://github.com/AloysJehwin/nexora |
| Live demo | https://nexora-ruddy-xi.vercel.app |
| Demo video | upload the final MP4 (2–4 min) |
| Agent account | https://hashscan.io/testnet/account/0.0.11758477 |
| Ledger topic | https://hashscan.io/testnet/topic/0.0.11758483 |
| Bloxchain Account | https://sepolia.basescan.org/address/0x24677144ADbA1C27B6D2753ddD3FBa4e56545470 |

## Partner: Hedera (Most Profitable Agent)

**How we used Hedera**

- The agent has its own account, `0.0.11758477`, and both earns from it (escrow becomes revenue when an AI pass is delivered or a human report is accepted) and spends from it (tester payouts, refunds, HCS, HFS and transfer fees).
- The revenue and cost ledger is published on HCS topic `0.0.11758483`: every revenue line, payout, Claude inference cost and per-run P&L. Transfers carry their transaction ID on HashScan; inference lines carry a receipt hash.
- Grading rules are hashed and committed to HCS topic `0.0.11758482` before testers are hired. Every intake, screening, grading and refund decision goes to `0.0.11758484`.
- The Mirror Node is the agent's eyes: escrow detection by memo, sybil screening of tester accounts, proof that a tester really used the product, and the real network fees it paid.
- Adaptive pricing: the price per accepted report rises when runway falls below a floor or a run attracts too many rejected reports, and the agent shuts down gracefully when it runs out.
- Payments from team wallets are marked internal and never counted as outside revenue.
- Order cap: every order gets a paid Claude intake review, so the agent takes at most 12 per hour and 3 per visitor per 10 minutes. Over the cap the API returns 429.
- "Was it worth it?": after delivery, only the client that placed the order can answer once, with a 1-5 rating and whether it would order again (yes, cheaper or no). The answer goes to the decisions topic as `run.verdict` and to the dashboard under "Would builders pay again?".

**Revenue so far**: _update before submitting._ As of 6 Dec, 20:30 IST: 6 orders, 2 refused at intake and 4 paid, all from team wallet `0.0.11758890`. No outside revenue yet. 30 HBAR escrow in, 12 HBAR refunded, 18 HBAR recognized from 3 AI passes. Costs 67.46 HBAR (25.21 inference, 19.25 network fees, 23 to fund team test accounts). Net −49.46 HBAR, mostly set-up and early Opus and HFS experiments.

## Partner: ParticleCS (Bloxchain)

**How we used Bloxchain**

Testers who want to be paid on EVM are paid from a Bloxchain governed Account on Base Sepolia (`0x2467…5470`), minted from the official BasicFactory. Authority is split: the human owner signs every policy change, the agent holds a custom `PAYOUT_AGENT` role plus Broadcaster, and a separate recovery address can reclaim ownership. The agent may only call `transfer` on USDC.

- **Allowed:** the agent pays 0.5 USDC to a tester (`0xdc2a20e3…`).
- **Rejected on chain:** moving WETH reverts with `TargetNotWhitelisted` (`0x33c1d01a…`), and `approve()` on USDC reverts with `NoPermission` (`0x65691c03…`).
- **Review before settle:** refunds are time-locked. The owner can cancel one (`0x9886ee53…`). Approving before the release time reverts with `BeforeReleaseTime` (`0xda2fbcc2…`). An owner-signed approval submitted by the agent settles it (`0x6e4f9d64…`).

Every Bloxchain event is mirrored to the Hedera decisions topic, so one audit trail covers both chains. Feedback is in [`FEEDBACK.md`](../FEEDBACK.md). _Add once done: "We submitted the Bloxchain Builder Feedback Form."_

## Still to do before submitting

- [ ] At least one outside payer: the Hedera track requires revenue from someone other than the builder.
- [ ] Bloxchain Builder Feedback Form (forms.gle/DKkTisEkeEeh7nay7) with the repo URL and the FEEDBACK.md link.
- [ ] Commit and push everything, so the public repo matches the video.
- [ ] Record the narration in your own voice; then the final video gets exported.
- [ ] On the dashboard: Building from Scratch track, project created, Hedera and ParticleCS selected.
