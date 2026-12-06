"use client";

import { useMemo, useState } from "react";
import { projectRun, type Prices, type UnitCosts } from "@/lib/economics";

/** What-if model of Nexora's monthly books, using the same unit economics as the run engine. */
export function RevenueCalculator({ prices, costs, fixedPerDay }: { prices: Prices; costs: UnitCosts; fixedPerDay: number }) {
  const production = {
    price: Math.round(12 / prices.hbarUsd),
    payout: Math.round(7.5 / prices.hbarUsd),
    review: Math.round(45 / prices.hbarUsd),
    reviewer: Math.round(30 / prices.hbarUsd),
  };
  const [review, setReview] = useState({ price: prices.reviewPrice, payout: prices.reviewerPayout });
  const [runs, setRuns] = useState(40);
  const [testers, setTesters] = useState(8);
  const [graded, setGraded] = useState(1.25);
  const [reviewPct, setReviewPct] = useState(25);
  const [price, setPrice] = useState(prices.pricePerReport);
  const [payout, setPayout] = useState(prices.testerPayout);
  const [hbarUsd, setHbarUsd] = useState(Math.round(prices.hbarUsd * 10_000) / 10_000);

  const m = useMemo(() => {
    const p: Prices = { ...prices, pricePerReport: price, testerPayout: payout, reviewPrice: review.price, reviewerPayout: review.payout, hbarUsd };
    const plain = projectRun(p, costs, { testers, gradedPerPlace: graded, review: false });
    const withReview = projectRun(p, costs, { testers, gradedPerPlace: graded, review: true });
    const mix = (k: keyof typeof plain) => (plain[k] as number) * (1 - reviewPct / 100) + (withReview[k] as number) * (reviewPct / 100);
    const perRun = { revenue: mix("revenue"), payouts: mix("payouts"), claude: mix("claude"), hedera: mix("hedera"), net: mix("net") };
    const fixed = fixedPerDay * 30;
    const month = {
      revenue: perRun.revenue * runs,
      payouts: perRun.payouts * runs,
      claude: perRun.claude * runs,
      hedera: perRun.hedera * runs,
      net: perRun.net * runs,
      fixed,
    };
    return { perRun, month, operating: month.net - fixed, breakEven: perRun.net > 0 ? Math.ceil(fixed / perRun.net) : Infinity, takeRate: price > 0 ? (price - payout) / price : 0 };
  }, [prices, costs, fixedPerDay, runs, testers, graded, reviewPct, price, payout, review, hbarUsd]);

  const h = (v: number, d = 1) => `${v.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d })} ℏ`;
  const usd = (v: number) => `$${(v * hbarUsd).toLocaleString("en-US", { maximumFractionDigits: v * hbarUsd < 100 ? 2 : 0, minimumFractionDigits: v * hbarUsd < 100 ? 2 : 0 })}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-5 rounded-lg border border-line bg-card p-5">
        <div className="flex flex-wrap gap-2">
          <Preset active={price === prices.pricePerReport && payout === prices.testerPayout} onClick={() => { setPrice(prices.pricePerReport); setPayout(prices.testerPayout); setReview({ price: prices.reviewPrice, payout: prices.reviewerPayout }); }}>
            Testnet price list ({prices.pricePerReport} ℏ)
          </Preset>
          <Preset active={price === production.price && payout === production.payout} onClick={() => { setPrice(production.price); setPayout(production.payout); setReview({ price: production.review, payout: production.reviewer }); }}>
            Production pricing ($12 a report)
          </Preset>
        </div>
        <Slider label="Runs per month" value={runs} min={1} max={500} step={1} onChange={setRuns} fmt={(v) => String(v)} />
        <Slider label="Paid tester places per run" value={testers} min={1} max={25} step={1} onChange={setTesters} fmt={(v) => String(v)} />
        <Slider label="Reports graded per paid place" value={graded} min={1} max={2} step={0.05} onChange={setGraded} fmt={(v) => `${v.toFixed(2)} · ${Math.round((1 - 1 / v) * 100)}% rejected`} />
        <Slider label="Runs that add a security review" value={reviewPct} min={0} max={100} step={5} onChange={setReviewPct} fmt={(v) => `${v}%`} />
        <div className="grid grid-cols-3 gap-3">
          <NumberField label="Price / report (ℏ)" value={price} onChange={setPrice} />
          <NumberField label="Tester gets (ℏ)" value={payout} onChange={setPayout} />
          <NumberField label="HBAR price ($)" value={hbarUsd} onChange={setHbarUsd} step={0.001} />
        </div>
        <p className="text-xs leading-relaxed text-muted">
          Take rate {Math.round(m.takeRate * 100)}%. A security review is {review.price} ℏ, of which the reviewer gets {review.payout} ℏ. Claude costs ${costs.gradeUsd.toFixed(4)} per graded report, ${costs.intakeUsd.toFixed(4)} per order and ${costs.synthUsd.toFixed(2)} per final report.
          Hedera fees use list prices: ${costs.hcsUsd} per HCS message, ${costs.transferUsd} per transfer, ${costs.fileUsd.toFixed(2)} per HFS receipt.
        </p>
      </div>

      <div className="rounded-lg border border-line bg-card p-5">
        <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">Monthly books</div>
        <div className="mt-3 grid grid-cols-2 gap-4">
          <Big label="Revenue" value={h(m.month.revenue, 0)} sub={usd(m.month.revenue)} />
          <Big label="Net after fixed costs" value={h(m.operating, 0)} sub={`${usd(m.operating)} · ${m.month.revenue ? Math.round((m.operating / m.month.revenue) * 100) : 0}% of revenue`} tone={m.operating >= 0 ? "good" : "bad"} />
        </div>
        <Waterfall
          rows={[
            ["Revenue from accepted work", m.month.revenue, "bg-ink/80"],
            ["Paid to testers and reviewers", -m.month.payouts, "bg-line"],
            ["Claude inference", -m.month.claude, "bg-claude"],
            ["Hedera network fees", -m.month.hedera, "bg-hedera"],
            ["Fixed costs (hosting, monitoring)", -m.month.fixed, "bg-faint"],
          ]}
          total={m.month.revenue}
          h={h}
        />
        <div className="rule-dashed my-4" />
        <dl className="space-y-1.5 text-[13px]">
          <Row k="Margin per run" v={`${h(m.perRun.net, 2)} (${usd(m.perRun.net)})`} />
          <Row k="Runs per month to cover fixed costs" v={Number.isFinite(m.breakEven) ? String(m.breakEven) : "never"} />
          <Row k="Per year at this pace" v={`${h(m.operating * 12, 0)} (${usd(m.operating * 12)})`} />
        </dl>
      </div>
    </div>
  );
}

function Preset({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full border px-3 py-1 text-xs font-medium transition ${active ? "border-ink bg-ink text-paper" : "border-line text-muted hover:border-ink hover:text-ink"}`}>
      {children}
    </button>
  );
}

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="num shrink-0 whitespace-nowrap text-muted">{fmt(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="calc-range mt-2 w-full" aria-label={label} />
    </div>
  );
}

function NumberField({ label, value, onChange, step = 0.5 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <label className="text-xs font-medium text-muted">
      {label}
      <input type="number" min={0} step={step} value={value} onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} className="num mt-1 text-ink" />
    </label>
  );
}

function Big({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "good" | "bad" }) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</div>
      <div className={`num mt-1 text-2xl font-medium tracking-tight ${tone === "good" ? "text-accent" : tone === "bad" ? "text-bad" : ""}`}>{value}</div>
      <div className="num text-xs text-muted">{sub}</div>
    </div>
  );
}

function Waterfall({ rows, total, h }: { rows: [string, number, string][]; total: number; h: (v: number, d?: number) => string }) {
  const max = Math.max(total, 1);
  return (
    <div className="mt-5 space-y-2">
      {rows.map(([label, v, cls]) => (
        <div key={label}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="text-muted">{label}</span>
            <span className="num">{v < 0 ? "−" : ""}{h(Math.abs(v), Math.abs(v) < 10 ? 2 : 0)}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line/40">
            <div className={`h-full rounded-full ${cls} transition-all duration-500`} style={{ width: `${Math.min(100, (Math.abs(v) / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd className="num text-right">{v}</dd>
    </div>
  );
}
