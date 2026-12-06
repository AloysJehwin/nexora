import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge, Card, Hbar, HcsLink, Label, Stat, StatusBadge, TxLink } from "@/components/ui";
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
          <Badge tone="good">Autonomous agent on Hedera</Badge>
          <h1 className="mt-4 text-[42px] font-semibold leading-[1.05] tracking-tight md:text-[54px]">
            Real people test your app.
            <br />
            You pay only for reports that hold up.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
            Nexora recruits testers, checks on Hedera that they really used your product, grades every report against rules it
            commits to HCS before anyone starts, and pays accepted testers from its own account. Unused escrow comes back to you
            automatically.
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
            <Row k="Security review (optional)" v={fmtHbar(hbar(e.REVIEW_PRICE_HBAR))} />
            <Row k="Rejected reports" v="free to you" />
            <Row k="Unused escrow" v="refunded" />
          </dl>
          <div className="rule-dashed my-4" />
          <p className="text-xs leading-relaxed text-muted">
            Prices rise automatically when the agent&apos;s runway is short or a run attracts too many bad reports. Every change is
            announced on HCS.
          </p>
        </Card>
      </section>

      <section>
        <ol className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-5">
          {[
            ["Escrow", "Pay the quote with a memo-tagged HBAR transfer. No wallet connect needed."],
            ["Commit", "Tasks, rubric and acceptance rules are hashed to HCS before recruiting."],
            ["Screen", "Applicants are checked on the Mirror Node: age, funding source, clustering."],
            ["Verify + grade", "On-chain usage is confirmed, then an LLM grades the report. Code decides payment."],
            ["Deliver", "Ranked report on Hedera File Service, testers paid, unused escrow refunded."],
          ].map(([t, d], i) => (
            <li key={t} className="bg-card p-4">
              <div className="num text-xs text-faint">0{i + 1}</div>
              <div className="mt-1 font-medium">{t}</div>
              <p className="mt-1 text-[13px] leading-snug text-muted">{d}</p>
            </li>
          ))}
        </ol>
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
