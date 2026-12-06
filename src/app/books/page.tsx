import { connection } from "next/server";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { AccountLink, Badge, Card, Hbar, HcsLink, Label, Stat, TxLink } from "@/components/ui";
import { env, hashscan } from "@/lib/config";
import { fmtHbar, fmtUsd, toHbar } from "@/lib/money";
import { agentSnapshot, booksSnapshot, loadDb } from "@/lib/view";

export const metadata = { title: "Books — Nexora" };

const CATEGORY_LABEL: Record<string, string> = {
  tester_payout: "Tester payouts (Hedera)",
  tester_payout_base: "Tester payouts (Base, via Bloxchain)",
  reviewer_payout: "Security reviewer payouts",
  inference: "LLM inference (mirrored)",
  accepted_report: "Accepted tester reports",
  security_review: "Security reviews",
};

export default function Books() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-line/40" />}>
      <BooksView />
    </Suspense>
  );
}

async function BooksView() {
  await connection();
  const db = await loadDb();
  const [{ books, networkFees, feeTxCount, netMargin }, agent] = await Promise.all([booksSnapshot(db), agentSnapshot(db)]);
  const e = env();
  const lines = [...db.ledger].sort((a, b) => b.ts.localeCompare(a.ts));
  const payers = new Map<string, { amount: number; runs: Set<string>; outside: boolean }>();
  for (const l of db.ledger) {
    if (l.kind !== "escrow_in" || !l.counterparty) continue;
    const p = payers.get(l.counterparty) ?? { amount: 0, runs: new Set<string>(), outside: !e.TEAM_ACCOUNTS.includes(l.counterparty) };
    p.amount += l.amount;
    if (l.runId) p.runs.add(l.runId);
    payers.set(l.counterparty, p);
  }
  const totalCosts = books.costs + books.overhead + networkFees;

  return (
    <div className="space-y-10">
      <AutoRefresh seconds={15} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">The books</h1>
          <p className="mt-2 max-w-2xl text-muted">
            Every line below is also published to the HCS ledger topic, with the transaction ID that proves it. Network fees are
            reconciled from the Mirror Node, not estimated.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          {agent.account ? <a className="underline" href={hashscan("account", agent.account)} target="_blank" rel="noreferrer">Agent account {agent.account} ↗</a> : null}
          {agent.topics.ledger ? <a className="underline" href={hashscan("topic", agent.topics.ledger)} target="_blank" rel="noreferrer">Ledger topic ↗</a> : null}
          {agent.topics.decisions ? <a className="underline" href={hashscan("topic", agent.topics.decisions)} target="_blank" rel="noreferrer">Decisions topic ↗</a> : null}
          {agent.topics.jobs ? <a className="underline" href={hashscan("topic", agent.topics.jobs)} target="_blank" rel="noreferrer">Jobs topic ↗</a> : null}
        </div>
      </div>

      <Card className="grid gap-8 p-6 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue (recognized)" value={<Hbar t={books.revenue} />} sub={`${books.acceptedReports} accepted report(s)`} />
        <Stat label="Costs" value={<Hbar t={totalCosts} />} sub={`incl. ${fmtHbar(networkFees, 4)} network fees over ${feeTxCount} tx`} />
        <Stat label="Net margin" value={<Hbar t={netMargin} className={netMargin < 0 ? "text-bad" : "text-accent"} />} sub={books.revenue > 0 ? `${((netMargin / books.revenue) * 100).toFixed(1)}% of revenue` : "no revenue yet"} />
        <Stat label="Escrow held" value={<Hbar t={books.liabilities} />} sub={`${fmtHbar(books.refunds)} refunded so far`} />
      </Card>

      <section className="grid gap-8 lg:grid-cols-3">
        <Card className="p-5">
          <Label>Revenue by line</Label>
          <dl className="mt-3 space-y-2 text-sm">
            {Object.entries(books.revenueByCategory).map(([k, v]) => <Row key={k} k={CATEGORY_LABEL[k] ?? k} v={fmtHbar(v)} />)}
            {Object.keys(books.revenueByCategory).length === 0 ? <p className="text-muted">None yet.</p> : null}
          </dl>
          <div className="rule-dashed my-4" />
          <Label>Costs by line</Label>
          <dl className="mt-3 space-y-2 text-sm">
            {Object.entries(books.costsByCategory).map(([k, v]) => <Row key={k} k={CATEGORY_LABEL[k] ?? k} v={fmtHbar(v)} />)}
            <Row k="Hedera network fees (Mirror Node)" v={fmtHbar(networkFees, 4)} />
            {books.overhead ? <Row k="Overhead (funding team test accounts)" v={fmtHbar(books.overhead)} /> : null}
          </dl>
          <div className="rule-dashed my-4" />
          <dl className="space-y-2 text-sm">
            <Row k="Gross billings (escrow received)" v={fmtHbar(books.escrowIn)} />
            <Row k="Net revenue after pass-through" v={fmtHbar(books.revenue - (books.costsByCategory.tester_payout ?? 0) - (books.costsByCategory.tester_payout_base ?? 0) - (books.costsByCategory.reviewer_payout ?? 0))} />
            <Row k="Starting capital (not revenue)" v={fmtHbar(books.seed)} />
          </dl>
        </Card>

        <Card className="p-5">
          <Label>Runway and adaptive state</Label>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={agent.mode === "normal" ? "good" : agent.mode === "conservative" ? "held" : "bad"}>{agent.mode}</Badge>
            <span className="text-sm text-muted">price factor ×{agent.priceMultiplier}</span>
          </div>
          {agent.runway ? (
            <dl className="mt-4 space-y-2 text-sm">
              <Row k="Balance" v={fmtHbar(agent.runway.balance)} />
              <Row k="Escrow owed to builders" v={fmtHbar(agent.runway.liabilities)} />
              <Row k="Free capital" v={fmtHbar(agent.runway.free)} />
              <Row k="Fixed costs per day" v={`${e.FIXED_COST_PER_DAY_HBAR} ℏ`} />
              <Row k="Runway" v={Number.isFinite(agent.runway.days) ? `${agent.runway.days.toFixed(1)} days` : "∞"} />
            </dl>
          ) : <p className="mt-4 text-sm text-muted">Agent account not configured.</p>}
          <div className="rule-dashed my-4" />
          <ul className="space-y-1.5 text-xs text-muted">
            <li>Runway &lt; {e.RUNWAY_WARN_DAYS} days → conservative: new quotes ×{1 + e.PRICE_STEP}.</li>
            <li>Runway &lt; {e.RUNWAY_FLOOR_DAYS} days → graceful shutdown: no new runs, all open escrow refunded, notice on HCS.</li>
            <li>Run rejection rate &gt; {e.REJECTION_RATE_THRESHOLD * 100}% → deep screening and price +{e.PRICE_STEP * 100}% for that run.</li>
          </ul>
        </Card>

        <Card className="p-5">
          <Label>Who paid Nexora</Label>
          <p className="mt-1 text-xs text-muted">Payers listed in TEAM_ACCOUNTS are marked and never counted as outside revenue.</p>
          <div className="mt-3 divide-y divide-line text-sm">
            {[...payers.entries()].map(([acct, p]) => (
              <div key={acct} className="flex items-center gap-2 py-2">
                <AccountLink id={acct} />
                <Badge tone={p.outside ? "good" : "held"}>{p.outside ? "outside" : "team"}</Badge>
                <span className="ml-auto num">{fmtHbar(p.amount)}</span>
              </div>
            ))}
            {payers.size === 0 ? <p className="py-2 text-muted">No payments yet.</p> : null}
          </div>
          <div className="rule-dashed my-4" />
          <Row k="Distinct people/agents paid" v={String(books.payees.length)} />
          <Row k="Inference mirrored (USD)" v={fmtUsd(db.ledger.filter((l) => l.mirrored).reduce((a, l) => a + (l.usd ?? 0), 0))} />
        </Card>
      </section>

      {db.agent.notices.length ? (
        <section>
          <h2 className="mb-3 font-semibold">Agent notices</h2>
          <Card className="divide-y divide-line text-sm">
            {db.agent.notices.slice(0, 8).map((n, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <Badge tone={n.level === "info" ? "neutral" : n.level === "warn" ? "held" : "bad"}>{n.level}</Badge>
                <span className="flex-1">{n.message}</span>
                <HcsLink hcs={n.hcs} />
              </div>
            ))}
          </Card>
        </section>
      ) : null}

      <section>
        <h2 className="mb-3 font-semibold">Ledger</h2>
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wider text-muted">
              <tr className="border-b border-line">
                <th className="px-4 py-2.5 font-medium">When</th>
                <th className="px-4 py-2.5 font-medium">Kind</th>
                <th className="px-4 py-2.5 font-medium">Line</th>
                <th className="px-4 py-2.5 text-right font-medium">HBAR</th>
                <th className="px-4 py-2.5 font-medium">Counterparty</th>
                <th className="px-4 py-2.5 font-medium">Proof</th>
                <th className="px-4 py-2.5 font-medium">HCS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lines.map((l) => {
                const sign = l.kind === "revenue" || l.kind === "seed" || l.kind === "escrow_in" ? "+" : "−";
                return (
                  <tr key={l.id}>
                    <td className="num whitespace-nowrap px-4 py-2.5 text-xs text-muted">{new Date(l.ts).toLocaleString()}</td>
                    <td className="px-4 py-2.5"><Badge tone={l.kind === "revenue" ? "good" : l.kind === "cost" || l.kind === "overhead" ? "bad" : "neutral"}>{l.kind.replace("_", " ")}</Badge></td>
                    <td className="px-4 py-2.5">{CATEGORY_LABEL[l.category] ?? l.category.replaceAll("_", " ")}<div className="text-xs text-muted">{l.note}</div></td>
                    <td className="num whitespace-nowrap px-4 py-2.5 text-right">{sign}{toHbar(l.amount).toFixed(4)}</td>
                    <td className="px-4 py-2.5"><AccountLink id={l.counterparty} /></td>
                    <td className="px-4 py-2.5">{l.mirrored ? <span className="text-xs text-muted">off-chain, receipt hash</span> : <TxLink id={l.txId} />}</td>
                    <td className="px-4 py-2.5"><HcsLink hcs={l.hcs} /></td>
                  </tr>
                );
              })}
              {lines.length === 0 ? <tr><td colSpan={7} className="px-4 py-6 text-center text-muted">No ledger lines yet.</td></tr> : null}
            </tbody>
          </table>
        </Card>
        <p className="mt-2 text-xs text-muted">Escrow is a liability until a report is accepted; only accepted work is revenue.</p>
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="num">{v}</dd>
    </div>
  );
}
