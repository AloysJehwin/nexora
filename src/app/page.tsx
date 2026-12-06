import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, Hbar, HcsLink, Label, Stat, StatusBadge, TxLink } from "@/components/ui";
import { RunFlow } from "@/components/run-flow";
import { booksSnapshot, loadDb } from "@/lib/view";
import { fmtHbar } from "@/lib/money";
import { env } from "@/lib/config";
import { hbar } from "@/lib/money";

export default function Home() {
  const e = env();
  return (
    <div className="space-y-14">
      <section className="grid gap-10 md:grid-cols-[1.25fr_1fr] md:items-end">
        <div>
          <h1 className="text-[42px] font-semibold leading-[1.05] tracking-tight md:text-[54px]">
            Real people test your app.
            <br />
            You pay only for reports that hold up.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
            An agent with its own Hedera account hires AI and human testers, grades their reports and pays them.
          </p>
          <div className="mt-7 flex gap-3">
            <Link href="/runs/new" className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:bg-ink/85">
              Order a test run
            </Link>
            <Link href="/board" className="rounded-md border border-line bg-card px-4 py-2.5 text-sm font-medium hover:border-ink">
              Earn as a tester
            </Link>
          </div>
        </div>
        <Card className="p-5">
          <Label>Price list</Label>
          <dl className="mt-3 space-y-2 text-sm">
            <Row k="Accepted tester report" v={fmtHbar(hbar(e.PRICE_PER_REPORT_HBAR))} />
            <Row k="…of which the tester receives" v={fmtHbar(hbar(e.TESTER_PAYOUT_HBAR))} />
            <Row k="AI tester pass" v={fmtHbar(hbar(e.AI_TESTER_PRICE_HBAR))} />
            <Row k="Security review (optional)" v={fmtHbar(hbar(e.REVIEW_PRICE_HBAR))} />
            <Row k="Rejected reports" v="free to you" />
            <Row k="Unused escrow" v="refunded" />
          </dl>
        </Card>
      </section>

      <section aria-label="How a run works">
        <RunFlow price={e.PRICE_PER_REPORT_HBAR} payout={e.TESTER_PAYOUT_HBAR} agentId={e.NEXORA_ACCOUNT_ID ?? "0.0.agent"} />
      </section>

      <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-line/40" />}>
        <Live />
      </Suspense>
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

async function Live() {
  await connection();
  const db = await loadDb();
  const { books, netMargin } = await booksSnapshot(db);
  const open = db.runs.filter((r) => r.status === "open");
  const decisions = db.reports
    .filter((r) => r.decision)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .slice(0, 8);
  return (
    <section className="grid gap-8 md:grid-cols-[1fr_1.2fr]">
      <div className="space-y-6">
        <Card className="grid grid-cols-2 gap-6 p-5">
          <Stat label="Revenue" value={<Hbar t={books.revenue} />} sub={`${books.outsidePayers.length} outside payer(s)`} />
          <Stat label="Paid to people" value={<Hbar t={(books.costsByCategory.tester_payout ?? 0) + (books.costsByCategory.reviewer_payout ?? 0)} />} sub={`${books.payees.length} distinct payee(s)`} />
          <Stat label="Net margin" value={<Hbar t={netMargin} />} sub="after inference and network fees" />
          <Stat label="Escrow held" value={<Hbar t={books.liabilities} />} sub="a liability, not revenue" />
        </Card>
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Open runs</h2>
            <Link href="/board" className="text-sm text-muted hover:text-ink">board →</Link>
          </div>
          {open.length === 0 ? (
            <p className="text-sm text-muted">No open runs right now.</p>
          ) : (
            <ul className="space-y-2">
              {open.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link href={`/runs/${r.id}`} className="flex items-center justify-between rounded-md border border-line bg-card px-4 py-3 hover:border-ink">
                    <span className="font-medium">{r.product.name}</span>
                    <span className="num text-sm text-muted">{fmtHbar(r.quote.testerPayout)} / report</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Latest decisions</h2>
        {decisions.length === 0 ? (
          <p className="text-sm text-muted">Decisions appear here as reports are graded. Each one is also published to HCS.</p>
        ) : (
          <Card className="divide-y divide-line">
            {decisions.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <StatusBadge s={r.status} />
                <span className="num text-muted">{r.account}</span>
                <span className="truncate text-muted">{r.decision!.reasonCode.replaceAll("_", " ")}</span>
                <span className="ml-auto flex items-center gap-3">
                  {r.payout?.txId ? <TxLink id={r.payout.txId} label="payout" /> : null}
                  <HcsLink hcs={r.decision!.hcs} />
                </span>
              </div>
            ))}
          </Card>
        )}
      </div>
    </section>
  );
}
