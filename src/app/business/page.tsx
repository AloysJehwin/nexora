import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { RevenueCalculator } from "@/components/revenue-calculator";
import { Badge, Card, Label } from "@/components/ui";
import { env } from "@/lib/config";
import { HEDERA_LIST_USD, projectRun, type Prices, type UnitCosts } from "@/lib/economics";
import { toHbar } from "@/lib/money";
import { hbarUsd } from "@/lib/agent/fx";
import { booksSnapshot, loadDb, unitCosts } from "@/lib/view";

export const metadata = { title: "Business model — Nexora" };

const h = (v: number, d = 2) => `${v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })} ℏ`;

export default function Business() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-line/40" />}>
      <BusinessView />
    </Suspense>
  );
}

async function BusinessView() {
  await connection();
  const db = await loadDb();
  const [fx, { books, networkFees, feeTxCount, netMargin }] = await Promise.all([hbarUsd(), booksSnapshot(db)]);
  const { costs, prices, source } = unitCosts(db, fx.rate);
  const e = env();
  const take = (prices.pricePerReport - prices.testerPayout) / prices.pricePerReport;
  const reviewTake = (prices.reviewPrice - prices.reviewerPayout) / prices.reviewPrice;

  return (
    <div className="space-y-16">
      <header className="max-w-3xl">
        <Badge tone="good">Business model</Badge>
        <h1 className="mt-4 text-[32px] font-semibold leading-[1.1] tracking-tight sm:text-[44px]">
          An agency with no staff. It sells testing, buys tester time and keeps the spread.
        </h1>
        <p className="mt-5 text-[17px] leading-relaxed text-muted">
          Builders pay only for reports that pass. Testers are paid within a minute of acceptance. Nexora keeps the difference, after paying for its own
          Claude calls and Hedera fees, and publishes every line of that to HCS.
        </p>
        <p className="mt-3 text-xs text-muted">
          Converted at 1 ℏ = ${prices.hbarUsd.toFixed(4)}, {fx.source === "network" ? "the rate in Hedera's exchange-rate file, read from the Mirror Node" : "the configured fallback rate (Mirror Node unavailable)"}.
        </p>
      </header>

      <Parties prices={prices} />
      <UnitStrip prices={prices} costs={costs} take={take} />
      <PricingCheck prices={prices} costs={costs} />
      <Streams prices={prices} take={take} reviewTake={reviewTake} />

      <section>
        <SectionHead title="What it could earn" lead="Move the sliders. The model uses the run engine's real prices, Claude costs measured on testnet and Hedera's published fees." />
        <RevenueCalculator prices={prices} costs={costs} fixedPerDay={e.FIXED_COST_PER_DAY_HBAR} />
        <p className="mt-3 text-xs text-muted">
          Claude grading: {source.grade}. Intake review: {source.intake}. Final report: {source.synth}. The production preset keeps the same {Math.round(take * 100)}% take at
          $12 a report, with a $45 security review.
        </p>
      </section>

      <UseCase prices={prices} costs={costs} />
      <HederaRole costs={costs} networkFees={networkFees} feeTxCount={feeTxCount} />
      <BloxchainRole />
      <Risks />

      <section>
        <SectionHead title="The books so far" lead="Live from the ledger. Team-wallet payments are internal tests and never count as outside revenue." />
        <Card className="grid gap-6 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Revenue recognized" value={h(toHbar(books.revenue))} sub={`${books.acceptedReports} accepted report(s)`} />
          <Kpi label="Outside payers" value={String(books.outsidePayers.length)} sub={`${books.insidePayers.length} team wallet(s) used for tests`} />
          <Kpi label="Net margin" value={h(toHbar(netMargin), 4)} sub="after inference and network fees" />
          <Kpi label="Escrow held for builders" value={h(toHbar(books.liabilities))} sub="a liability, never revenue" />
        </Card>
        <p className="mt-3 text-sm"><Link href="/books" className="underline decoration-line underline-offset-2 hover:decoration-ink">Every ledger line, with its transaction and HCS message →</Link></p>
      </section>
    </div>
  );
}

function SectionHead({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mb-5 max-w-2xl">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      {lead ? <p className="mt-1.5 text-muted">{lead}</p> : null}
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="num mt-1 text-xl font-medium tracking-tight">{value}</div>
      <div className="mt-0.5 text-xs text-muted">{sub}</div>
    </div>
  );
}

function Parties({ prices }: { prices: Prices }) {
  const cards = [
    {
      who: "Builders",
      role: "the customers",
      body: "Teams who need real people to try a product before launch. They write a brief, get a quote and escrow HBAR with a memo. No wallet connection, no subscription.",
      pays: `${prices.pricePerReport} ℏ per accepted report, ${prices.reviewPrice} ℏ for a security review. Rejected reports are free; unused escrow is refunded.`,
    },
    {
      who: "Testers",
      role: "the supply",
      body: "Anyone with a Hedera account, or an EVM wallet for USDC on Base. They apply, do the tasks with their own account and submit a report.",
      pays: `Receive ${prices.testerPayout} ℏ per accepted report (${prices.reviewerPayout} ℏ for a review) within about a minute, from the agent's own account.`,
    },
    {
      who: "Nexora",
      role: "the operator",
      body: "An agent with its own Hedera account. It quotes, screens, verifies on-chain use, grades with Claude, pays, delivers the report with a receipt on HFS and refunds the rest.",
      pays: "Keeps the spread. Pays for every Claude call and network fee itself, and raises prices when its runway runs short.",
    },
  ];
  return (
    <section>
      <SectionHead title="Who pays whom" />
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.who} className="flex flex-col p-5">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold">{c.who}</span>
              <span className="text-sm text-muted">{c.role}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{c.body}</p>
            <div className="rule-dashed my-4" />
            <p className="text-sm leading-relaxed">{c.pays}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}

function UnitStrip({ prices, costs, take }: { prices: Prices; costs: UnitCosts; take: number }) {
  const gradedPerPlace = 1.25;
  // Per accepted report: grading for it and its share of rejected ones; its screenings, decisions and ledger lines.
  const claude = (costs.gradeUsd * gradedPerPlace) / prices.hbarUsd;
  const hcs = Math.ceil(gradedPerPlace * 1.3) + gradedPerPlace * 2 + 2;
  const hedera = (hcs * costs.hcsUsd + costs.transferUsd) / prices.hbarUsd;
  const keep = prices.pricePerReport - prices.testerPayout - claude - hedera;
  const perRun = (costs.intakeUsd + costs.synthUsd + 7 * costs.hcsUsd + costs.fileUsd) / prices.hbarUsd;
  const parts: [string, number, string][] = [
    ["Tester", prices.testerPayout, "bg-ink"],
    ["Claude grading", claude, "bg-claude"],
    ["Hedera fees", hedera, "bg-hedera"],
    ["Nexora keeps", keep, "bg-accent"],
  ];
  return (
    <section>
      <SectionHead title="One accepted report" lead={`The builder pays ${prices.pricePerReport} ℏ. Here is where it goes, including the cost of the reports Nexora rejects (one in five here), which the builder never pays for.`} />
      <Card className="p-5">
        <div className="flex h-10 overflow-hidden rounded-md">
          {parts.map(([label, v, cls]) => (
            <div key={label} className={`${cls} flex items-center justify-center`} style={{ width: `${Math.max(0.6, (v / prices.pricePerReport) * 100)}%` }} title={`${label}: ${h(v, 3)}`}>
              {v / prices.pricePerReport > 0.12 ? <span className="num truncate px-2 text-xs font-medium text-paper">{h(v)}</span> : null}
            </div>
          ))}
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
          {parts.map(([label, v, cls]) => (
            <div key={label}>
              <dt className="flex items-center gap-2 text-muted"><span className={`h-2 w-2 rounded-sm ${cls}`} />{label}</dt>
              <dd className="num mt-0.5 text-lg">{h(v, 3)}</dd>
              <dd className="num text-xs text-muted">{((v / prices.pricePerReport) * 100).toFixed(1)}%</dd>
            </div>
          ))}
        </dl>
        <div className="rule-dashed my-4" />
        <p className="text-sm text-muted">
          Gross take {Math.round(take * 100)}%. On top, each run carries about {h(perRun, 2)} of fixed cost: Claude&apos;s intake review and final report, the delivery receipt on HFS and the run&apos;s own HCS messages.
          Claude grading is the largest cost after the tester, which is why reports are graded only after the free Mirror Node checks pass.
        </p>
      </Card>
    </section>
  );
}

/** Is the live price list profitable at today's HBAR rate? The cost-covering price for a typical run. */
function PricingCheck({ prices, costs }: { prices: Prices; costs: UnitCosts }) {
  const shape = { testers: 8, gradedPerPlace: 1.25, review: false };
  const now = projectRun(prices, costs, shape);
  const target = 0.25;
  // Cost of one accepted report in a typical run, with the run's fixed costs spread over its places.
  const costPerReport = prices.testerPayout + (now.claude + now.hedera) / shape.testers;
  const floor = costPerReport / (1 - target);
  const ok = now.netPct >= target;
  const usd = (v: number) => `$${(v * prices.hbarUsd).toFixed(2)}`;
  return (
    <section>
      <Card className={`p-5 ${ok ? "" : "border-held/40 bg-held-soft/40"}`}>
        <div className="flex flex-wrap items-center gap-2">
          <Label>Pricing check at today&apos;s HBAR rate</Label>
          <Badge tone={ok ? "good" : "held"}>{ok ? "covers costs" : "margin below target"}</Badge>
        </div>
        <p className="mt-2 text-sm leading-relaxed">
          The live price list charges {prices.pricePerReport} ℏ ({usd(prices.pricePerReport)}) per accepted report. On a typical 8-tester run Nexora keeps{" "}
          <span className="num font-medium">{h(now.net)}</span> ({Math.round(now.netPct * 100)}% of revenue) after Claude ({h(now.claude)}) and Hedera ({h(now.hedera)}).
          {ok
            ? ` That is above the ${Math.round(target * 100)}% target.`
            : ` To keep a ${Math.round(target * 100)}% margin at today's rate, a report should cost about ${h(floor, 1)} (${usd(floor)}), or grading should move to a cheaper model.`}
        </p>
        <p className="mt-2 text-xs text-muted">Claude is billed in dollars and testers are paid in HBAR, so a falling HBAR price squeezes the margin. This check reruns on every page load.</p>
      </Card>
    </section>
  );
}

function Streams({ prices, take, reviewTake }: { prices: Prices; take: number; reviewTake: number }) {
  const rows: [string, string, string, "live" | "base" | "next"][] = [
    ["Accepted tester reports", `Builder pays ${prices.pricePerReport} ℏ, tester gets ${prices.testerPayout} ℏ`, `${Math.round(take * 100)}%`, "live"],
    ["Security reviews", `Builder pays ${prices.reviewPrice} ℏ, reviewer gets ${prices.reviewerPayout} ℏ`, `${Math.round(reviewTake * 100)}%`, "live"],
    ["USDC payouts for EVM testers", "Testers without a Hedera wallet are paid USDC from a Bloxchain governed Account on Base. Same price to the builder, a bigger tester pool.", "same take", "base"],
    ["Release testing plans", "A run on every release with a standing tester pool, billed monthly.", "subscription", "next"],
    ["Ecosystem programs", "A foundation or grant program escrows once for many projects; one payer, many runs.", "volume", "next"],
    ["Verified tester pool", "Testers with a clean decision history on HCS get first pick; builders pay a premium for them.", "premium", "next"],
  ];
  return (
    <section>
      <SectionHead title="Revenue streams" lead="Two are live today. The others reuse the same rails: escrow, rules on HCS, graded work and automatic payouts." />
      <Card className="divide-y divide-line">
        {rows.map(([name, how, cut, state]) => (
          <div key={name} className="grid gap-1 px-4 py-3.5 sm:grid-cols-[1.1fr_2fr_auto_auto] sm:items-center sm:gap-4">
            <div className="font-medium">{name}</div>
            <div className="text-sm text-muted">{how}</div>
            <div className="num text-sm">{cut}</div>
            <div>{state === "live" ? <Badge tone="good">live</Badge> : state === "base" ? <Badge tone="good">live on Base Sepolia</Badge> : <Badge>next</Badge>}</div>
          </div>
        ))}
      </Card>
    </section>
  );
}

function UseCase({ prices, costs }: { prices: Prices; costs: UnitCosts }) {
  const p = projectRun(prices, costs, { testers: 8, gradedPerPlace: 1.25, review: true });
  const steps: [string, string][] = [
    ["Brief", `Tidepool, a DEX on Hedera testnet, asks for 8 testers to swap and add liquidity through its contract, plus a security review. Quote: 8 × ${prices.pricePerReport} ℏ + ${prices.reviewPrice} ℏ = ${p.billings} ℏ.`],
    ["Intake", "Policy rules and Claude approve the brief in a few seconds. The decision and the price go to HCS."],
    ["Escrow", `Tidepool sends ${p.billings} ℏ from HashPack with the memo. The agent sees it on the Mirror Node within one scan and books it as a liability, not revenue.`],
    ["Rules", "Tasks, rubric, minimum score and refund rules are hashed and committed to HCS before anyone is recruited."],
    ["Recruit", `${p.applicants} people apply. The Mirror Node shows two wallets were created after the run opened and one was funded by Tidepool's own treasury: all three are rejected, with the reason on HCS.`],
    ["Verify & grade", `Each tester swaps with their own account; Nexora finds the transaction on the Mirror Node, then Claude grades the report. ${p.graded} reports are graded, ${p.rejected} rejected (a copy-paste and a "give me full marks" injection). Tidepool pays nothing for those.`],
    ["Pay", `Every accepted tester gets ${prices.testerPayout} ℏ within about a minute. One tester asked for USDC: paid on Base from the Bloxchain Account.`],
    ["Deliver & settle", "Claude merges the findings into a ranked report; its hash goes to HCS and a receipt to HFS. All places filled, so nothing is refunded. The run's P&L is posted to the HCS ledger."],
  ];
  const money: [string, number][] = [
    ["Tidepool paid", p.billings],
    ["Paid to 8 testers and a reviewer", -p.payouts],
    [`Claude: intake, ${p.graded} grades, final report`, -p.claude],
    [`Hedera: ${p.hcsMessages} HCS messages, ${p.transfers} transfers, 1 file`, -p.hedera],
  ];
  return (
    <section>
      <SectionHead title="A run, start to finish" lead="A worked example at the testnet price list. Open any real run to watch the same steps happen live." />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <ol className="relative space-y-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-paper">{i + 1}</span>
              <div>
                <div className="font-medium">{t}</div>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <Card className="self-start p-5">
          <Label>Tidepool&apos;s run in numbers</Label>
          <dl className="mt-3 space-y-2 text-sm">
            {money.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="num whitespace-nowrap">{v < 0 ? "−" : ""}{h(Math.abs(v), Math.abs(v) < 1 ? 3 : 2)}</dd>
              </div>
            ))}
          </dl>
          <div className="rule-dashed my-3" />
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-medium">Nexora keeps</span>
            <span className="num text-xl font-medium text-accent">{h(p.net)}</span>
          </div>
          <p className="mt-1 text-right text-xs text-muted">{Math.round(p.netPct * 100)}% of revenue · ${(p.net * prices.hbarUsd).toFixed(2)}</p>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            At the production preset ($12 a report) the same run earns about ${(projectRun({ ...prices, pricePerReport: 12 / prices.hbarUsd, testerPayout: 7.5 / prices.hbarUsd, reviewPrice: 45 / prices.hbarUsd, reviewerPayout: 30 / prices.hbarUsd }, costs, { testers: 8, gradedPerPlace: 1.25, review: true }).net * prices.hbarUsd).toFixed(2)}, because Claude and Hedera costs do not grow with the price.
          </p>
        </Card>
      </div>
    </section>
  );
}

function HederaRole({ costs, networkFees, feeTxCount }: { costs: UnitCosts; networkFees: number; feeTxCount: number }) {
  const rows: [string, string, string][] = [
    ["Mirror Node", "Detects memo-tagged escrow payments, screens applicants (account age, who funded them, clusters) and proves each tester really used the product.", "free reads"],
    ["Consensus Service (HCS)", "Commits each run's rules before recruiting; records every intake, screening and payout decision, every ledger line and each run's P&L.", `$${HEDERA_LIST_USD.hcsMessage} a message`],
    ["HBAR transfers", "Pays testers from the agent's own account and refunds unused escrow to the payer.", `$${HEDERA_LIST_USD.cryptoTransfer} each`],
    ["File Service (HFS)", "Stores a short delivery receipt with the report's sha256. The full report would cost about 1.8 HBAR per KB, more than a small run earns.", `$${(costs.fileUsd).toFixed(2)} a run`],
    ["Scheduled transactions", "Payouts above the hot-wallet cap wait for a human co-signature from a 2-of-2 treasury.", `$${HEDERA_LIST_USD.scheduleCreate} each`],
  ];
  const avg = feeTxCount ? toHbar(networkFees) / feeTxCount : 0;
  return (
    <section>
      <SectionHead title="What Hedera does" lead="Hedera is the payment rail, the audit log and the data source. Fixed, dollar-priced fees are what make a 2.5 ℏ payout worth sending." />
      <Card className="divide-y divide-line">
        {rows.map(([svc, use, fee]) => (
          <div key={svc} className="grid gap-1 px-4 py-3.5 sm:grid-cols-[1fr_2.4fr_auto] sm:items-center sm:gap-4">
            <div className="flex items-center gap-2 font-medium"><span className="h-2 w-2 rounded-full bg-hedera" />{svc}</div>
            <div className="text-sm text-muted">{use}</div>
            <div className="num text-sm sm:text-right">{fee}</div>
          </div>
        ))}
      </Card>
      <p className="mt-3 text-sm text-muted">
        Measured: the agent has paid {h(toHbar(networkFees), 4)} in network fees over {feeTxCount} transactions so far, an average of {avg.toFixed(5)} ℏ each, reconciled from the
        Mirror Node rather than estimated. No escrow contract is needed: a memo-tagged transfer plus rules committed to HCS does the job.
      </p>
    </section>
  );
}

function BloxchainRole() {
  const points: [string, string][] = [
    ["Governed, not a bare key", "EVM testers are paid USDC from a Bloxchain Account on Base Sepolia. The agent holds a narrow PAYOUT_AGENT role, not the treasury."],
    ["Allow-listed actions", "The Account only lets the agent call transfer() on USDC. Moving another token or calling approve() is refused on-chain, and both refusals are on record."],
    ["Refunds wait for a human", "Refunds go through a time lock the owner can cancel; early settlement is refused unless the owner signs."],
    ["One audit trail", "Every Base event is mirrored to Nexora's HCS decisions topic, so one Hedera log covers both chains. The whole demo cost about 0.00014 ETH of gas."],
  ];
  return (
    <section>
      <SectionHead title="What Bloxchain does" lead="It widens the tester pool to EVM wallets without giving the agent an unlimited key on a second chain." />
      <div className="grid gap-4 sm:grid-cols-2">
        {points.map(([t, d]) => (
          <Card key={t} className="p-5">
            <div className="flex items-center gap-2 font-medium"><span className="h-2 w-2 rounded-full bg-base" />{t}</div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{d}</p>
          </Card>
        ))}
      </div>
      <p className="mt-3 text-sm"><Link href="/guardrails" className="underline decoration-line underline-offset-2 hover:decoration-ink">See every governed transaction on Base Sepolia →</Link></p>
    </section>
  );
}

function Risks() {
  const e = env();
  const rows: [string, string][] = [
    ["Fake testers", `Screening on the Mirror Node rejects wallets created after the run opened, wallets funded by the builder, the agent or a team wallet, and clusters of more than ${e.CLUSTER_LIMIT} per funder.`],
    ["Low-effort or AI-written reports", `Claude flags filler, off-topic text and prompt injection; code rejects anything under ${e.MIN_REPORT_SCORE}. If more than ${e.REJECTION_RATE_THRESHOLD * 100}% are rejected, screening deepens and that run's price rises ${e.PRICE_STEP * 100}%.`],
    ["Running out of money", `Under ${e.RUNWAY_WARN_DAYS} days of runway, new quotes cost ${e.PRICE_STEP * 100}% more. Under ${e.RUNWAY_FLOOR_DAYS} days, Nexora stops taking runs and refunds all open escrow.`],
    ["A leaked agent key", `Hot-wallet payouts are capped at ${e.PAYOUT_CAP_HBAR} ℏ; anything larger needs a human co-signature. On Base, the Bloxchain guard limits the key to USDC transfers.`],
    ["Fake revenue", "Intake refuses briefs where testers would pay the builder. Payments from team wallets are labelled internal and never count as outside revenue."],
  ];
  return (
    <section>
      <SectionHead title="Risks the agent prices in" />
      <Card className="divide-y divide-line">
        {rows.map(([t, d]) => (
          <div key={t} className="grid gap-1 px-4 py-3.5 sm:grid-cols-[1fr_3fr] sm:gap-4">
            <div className="font-medium">{t}</div>
            <div className="text-sm text-muted">{d}</div>
          </div>
        ))}
      </Card>
    </section>
  );
}
