# Nexora: service-agent ideas (agent does real work, customers pay)

Direction from the team: the agent should not just move money. It should do a real job that people would pay for, the way Figma's agents build sites or Vercel deploys apps, and earn a margin on that work.

This puts Nexora in Hedera's **Most Profitable Agent** track ($4k / $2k / $1k). The track's hard rule is that the agent must receive at least one payment for work from someone **other than the team**, and it must pay for at least one of its own inputs from its own Hedera account. Both have to be visible on HashScan. A consumer-facing service makes the outside-payment rule easier to meet, because real users pay with their own wallets.

## The input-cost trick every idea needs

LLM and hosting bills are normally paid by card, so they don't appear on HashScan. Each idea below is designed so the agent's real costs land on Hedera:
- **Subcontract part of the job and pay on Hedera:** pay human contributors, or other teams' x402 services.
- **Store or serve the output on Hedera:** File Service (HFS) and HCS fees are real, per-use costs paid to the network.
- **Record the off-chain LLM cost** in an HCS ledger next to the on-chain costs, so the profit-and-loss statement adds up.

## Simplest way to take payments (works for every idea)

Show "send N HBAR to `0.0.<agent>` with memo `<orderId>`" plus a QR code, then poll the Mirror Node for an incoming transfer with that memo. No wallet integration is needed, and HashPack, Blade or any exchange wallet works. Add x402 (Blocky402) as a second route so *agents* can pay too, which earns the "earning from other teams' agents" extra point.

---

## 1. Nexora Ads: an AI performance-marketing agency (top pick for engagement)

**The Web2 equivalent:** Google Ads or affiliate cost-per-action networks, except the agent does the whole agency job.

**How it works:**
1. An **advertiser** (a project, dApp or creator) pays a budget plus a fee, for example a 30 HBAR budget plus a 15% fee: "get 25 real people to try my dApp and tell me what's broken".
2. The agent writes the campaign: the brief, ad copy, a cover image and the task definition, such as "make one swap on our testnet app, then answer 3 questions". It publishes the campaign on a public **quest board**.
3. **Participants** do the task and submit their Hedera account ID plus proof (a transaction ID, link or screenshot).
4. The agent **verifies each submission**:
   - It checks on the Mirror Node that the account really touched the advertiser's contract or topic after the campaign started.
   - It applies sybil checks (account age, funding source, one payout per account).
   - An LLM grades the free-text feedback.
5. It **pays valid participants in HBAR**, with extra for genuinely useful feedback. These payouts are the input costs on HashScan.
6. It sends the advertiser a **campaign report** with conversions, cost per action, top feedback themes and bugs found.
7. It keeps the fee plus anything not spent on rejected submissions. Every action goes to an HCS ledger.

**Adaptive behaviour (Hedera's "adaptive agent" archetype):** if the fraud rate rises, it tightens verification or pauses the campaign. If the budget is draining with poor results, it lowers payouts and tells the advertiser.

| | |
|---|---|
| **Who pays** | Advertisers. Tonight that means other hackathon teams who want real testers and feedback before the deadline; outside the hackathon, any dApp launching. |
| **What the agent pays for (on HashScan)** | Participant payouts (subcontracted human work), HCS ledger fees, and optionally a wallet-screening x402 service from another team (for example preflight's risk checks on Hedera) for sybil filtering. |
| **User engagement** | Two-sided: advertisers create campaigns, participants earn HBAR doing tasks. The most "people using it" of any idea here. |
| **Second bounty** | **ParticleCS fits naturally.** The campaign budget sits in a **Bloxchain governed escrow** on Base Sepolia, for advertisers paying from EVM chains. The advertiser is Owner and the agent holds a narrow payout role. Allowed: paying out the whitelisted reward token. Rejected on-chain: the agent calling anything else, such as trying to move the budget with a non-whitelisted function or token. Refunds of unused budget go through the time-locked review flow (review-before-settle). |
| **Why it's different** | Nothing visible at this event does campaigns or acquisition. Existing entries sell data, risk checks or reviews to agents. Here the customers are humans with a real job to get done. |
| **Risks** | (1) It can read as "paid engagement farming", so frame it as verified user testing and feedback rather than likes. Verify on-chain actions and pay more for quality. (2) It's the most UI of any idea: a campaign form, a quest board and a submission page. (3) Cold start: seed one campaign yourselves, but revenue only counts when an outside advertiser pays. |
| **Feasibility** | **Medium.** About 8–9 hours for two people with Claude Code. |
| **Minimal slice** | One page each for creating a campaign (with the memo payment), the quest board with submissions, and the report. The verifier: Mirror Node check, LLM grading, HBAR payout, HCS log. At least one outside advertiser and three or more participants paid. Bloxchain escrow with one allowed and one rejected transaction. |
| **Stretch** | x402 so other teams' agents can buy campaigns; mainnet via Blocky402; HCS-14 identity; a shareable results page per campaign. |

---

## 2. Nexora Sites: prompt-to-live-website, hosted on Hedera (safest build)

**The Web2 equivalent:** Vercel, v0 or Framer, as a pay-per-site agent with no signup.

**How it works:**
1. The user describes a site ("landing page for my coffee shop", "project page for my hackathon dApp") or pastes a GitHub URL, and pays about 1–2 HBAR.
2. The agent writes a single-page site (HTML and CSS, with a generated hero image) and checks it with an LLM review step.
3. It **stores the site on Hedera File Service**. The FileCreate and FileAppend fees are the agent's hosting cost, paid from its own account and visible on HashScan.
4. It serves the site at `nexora.app/s/<fileId>` through a small gateway that reads the file from Hedera. The page hash is recorded on HCS, so the site is verifiably unchanged.
5. Edits are paid revisions: each "make the header blue" is a new paid job and a new file version.

**Economics you can show judges:** HFS charges per transaction, roughly $0.05 per create or append of about 4 KB (check the current fee schedule). A 20–30 KB page therefore costs about $0.30–0.45 to store, plus mirrored LLM cost, against a price of about $1. **The per-job profit-and-loss statement is exact and on-chain.** It's adaptive too: bigger pages cost more, so the agent quotes the price from the page size before it takes payment.

| | |
|---|---|
| **Who pays** | Anyone who wants a quick page: small businesses, creators, and hackathon teams tonight that need a project page for their submission. |
| **What the agent pays for (on HashScan)** | Hosting on Hedera File Service plus HCS fees. Optionally it buys the hero image from another team's x402 image service. |
| **User engagement** | Instant gratification: pay, and get a live URL in under a minute. Easy to demo and easy to get friends and Discord members to try. |
| **Second bounty** | Weaker fit. **ParticleCS:** the agent's earnings move to a Bloxchain treasury where only whitelisted payouts work, which is generic. **Tachi:** add a second payment rail, "pay for your site from Bitcoin" via x402 with a test ERC-20 on Tachi Signet. That's a better story, but Tachi's funding step is risky. |
| **Why it's different** | Site builders exist in Web2, but an agent that runs as its own business, with hosting costs on-chain and verifiable content, hasn't been seen at this event. |
| **Risks** | HFS file size limit (about 1 MB, so keep sites to one page); generated-site quality; judges may ask "why on-chain?" (answer: pay-per-use, no account, verifiable hosting, an agent with its own books). |
| **Feasibility** | **High.** About 5–6 hours for the core. |
| **Minimal slice** | A prompt form with memo payment, then generation, HFS storage, the gateway URL, and an HCS ledger. Three or more outside paying users. Revenue and cost table in the README. |
| **Stretch** | Paid edits/versioning; custom subdomains; mainnet via Blocky402; x402 so agents can buy sites for their humans. |

---

## 3. Nexora Launch Kit: a submission-prep agent for hackathon teams (best odds of real revenue tonight)

**The Web2 equivalent:** a launch or PR agency, priced at 2 HBAR.

There are 800+ hackers at this event with the same deadline and the same checklist. A team pastes its GitHub repo and picks its sponsors. For a few HBAR the agent:
- audits the repo against ETHGlobal and sponsor rules (Hedera's HashScan links and README sections, ParticleCS's FEEDBACK.md, Tachi's security note, a 2–4 minute video, commit history);
- drafts the missing sections, an architecture diagram (Mermaid) and a demo-video script;
- generates a logo and cover image;
- opens a pull request clearly labelled as AI-generated, with an attribution note, since ETHGlobal requires AI usage to be attributed.

| | |
|---|---|
| **Who pays** | Other teams, as humans or through their agents over x402. Highest chance of 3+ genuine outside payments today. |
| **What it pays for** | HCS ledger fees; an image from another team's x402 service; storing reports on HFS. |
| **Second bounty** | ParticleCS treasury (generic) or a Tachi payment rail. |
| **Risks** | It's "meta", and judges may rate it as less ambitious. Demand peaks in the last hours, exactly when you're busiest, so it must be live by about 15:00 IST. Hedera's free `hackathon-helper` skill overlaps with the audit part. |
| **Feasibility** | **High** (about 5 hours). |

---

## 4. Nexora Localize: AI translation with paid human reviewers

**The Web2 equivalent:** Gengo or Lokalise.

A project pays per language to localize its README, app strings or docs. The agent translates with an LLM, then **pays a native-speaker reviewer in HBAR** to check each file (human subcontracting, visible on HashScan). Reviewers are graded and earn reputation. The agent keeps the margin between the client price and the reviewer cost.

- **Engagement:** two-sided, like Ads.
- **Risk:** low demand tonight.
- **Feasibility:** medium-high.
- **Assessment:** a solid "subcontracting agent", but less exciting.

## 5. Nexora Test Crowd: agent-run user testing (focused version of #1)

Same engine as Nexora Ads, but limited to one product: "pay X HBAR, get N verified testers and a UX report". Fewer moving parts than a general ad agency and easier to defend ethically, since it is clearly not engagement farming. Pick this if #1 feels too broad.

---

## Recommendation

| If you want… | Build | Second bounty |
|---|---|---|
| The idea you described (ad campaigns, user engagement, real work behind the scenes) | **#1 Nexora Ads**, scoped down toward #5 if time gets tight | **ParticleCS** (campaign budget as a governed escrow, with review-before-settle refunds) |
| The safest build with the cleanest on-chain economics | **#2 Nexora Sites** | ParticleCS treasury, or Tachi as a Bitcoin payment rail if its faucet works |

Whatever you pick, two things decide qualification:
1. **Get outside payments early.** Have the paid flow live by about 15:00 IST, post it in the ETHGlobal and Hedera Discord channels, and ask mentors and friends to pay **from their own wallets** (never fund them from yours).
2. **Show the books.** Keep a ledger on HCS, a "who paid us" table with HashScan links in the README, and a revenue minus costs equals margin line in the demo video.
