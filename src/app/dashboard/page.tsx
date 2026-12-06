import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { signOutAction } from "@/app/actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { AccountLink, Badge, Hbar, HcsLink, StatusBadge, TxLink } from "@/components/ui";
import { AI_PERSONAS } from "@/lib/agent/ai-testers";
import { escrowRemaining } from "@/lib/agent/pricing";
import { verdictLine } from "@/lib/agent/verdict";
import { fmtHbar } from "@/lib/money";
import { currentRole } from "@/lib/session";
import type { AiTest, Application, DbShape, Report, Run } from "@/lib/types";
import { booksSnapshot, loadDb } from "@/lib/view";

export const metadata = { title: "Dashboard — Nexora" };

export default function Dashboard() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-line/40" />}>
      <DashboardView />
    </Suspense>
  );
}

async function DashboardView() {
  await connection();
  const role = await currentRole();
  if (!role) redirect("/dashboard/sign-in");
  const db = await loadDb();
  const { books, netMargin } = await booksSnapshot(db);
  const verdicts = db.runs.filter((r) => r.verdict);
  const delivered = db.runs.filter((r) => r.delivery && r.builderKeyHash && !r.verdict).length;
  const ai = db.aiTests ?? [];
  const paidRuns = db.runs.filter((r) => r.payment);
  const builders = new Set(paidRuns.map((r) => r.payment!.payer));
  const people = new Set(db.applications.map((a) => a.account));
  const testingNow =
    ai.filter((t) => t.status === "running").length +
    db.applications.filter((a) => a.screening.status === "accepted" && !db.reports.some((r) => r.applicationId === a.id) && db.runs.find((r) => r.id === a.runId)?.status === "open").length;

  return (
    <div className="space-y-10">
      <AutoRefresh seconds={5} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Every order, tester and AI pass, updated every 5 seconds.
            {testingNow ? <span className="text-held"> {testingNow} testing right now.</span> : null}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${role === "operator" ? "bg-ink text-paper" : "bg-line/60 text-ink"}`}>
            {role === "operator" ? "Operator" : "Viewer · read-only"}
          </span>
          <form action={signOutAction}>
            <button className="rounded-md border border-line bg-card px-3 py-1.5 text-sm hover:border-ink">Sign out</button>
          </form>
        </div>
      </div>

      <dl className="grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-6 [&>div]:bg-card [&>div]:p-4 gap-px">
        <Kpi label="Orders" value={String(db.runs.length)} sub={`${db.runs.filter((r) => r.status === "open").length} open · ${db.runs.filter((r) => r.status === "awaiting_payment").length} awaiting escrow`} />
        <Kpi label="Builders who paid" value={String(builders.size)} sub={`${books.outsidePayers.length} outside · ${books.insidePayers.length} team`} />
        <Kpi label="People who applied" value={String(people.size)} sub={`${db.applications.length} application${db.applications.length === 1 ? "" : "s"} · ${db.applications.filter((a) => a.screening.status === "accepted").length} accepted · ${db.applications.filter((a) => a.screening.status === "rejected").length} turned away`} />
        <Kpi label="AI passes" value={String(ai.filter((t) => t.status === "done").length)} sub={`${ai.filter((t) => t.status === "running").length} running · ${ai.filter((t) => t.status === "failed").length} failed`} />
        <Kpi label="Revenue" value={<Hbar t={books.revenue} />} sub={`${fmtHbar(books.liabilities)} escrow held`} />
        <Kpi label="Net margin" value={<Hbar t={netMargin} className={netMargin < 0 ? "text-bad" : ""} />} sub="after people, Claude and fees" />
      </dl>

      <Section title="Orders" note="Who ordered testing, what they paid, and where each run stands.">
        <Table head={["Product", "Ordered by", "Placed", "Status", "Escrow", "Testers", "Revenue", "Margin", "Left in escrow"]}>
          {db.runs.map((r) => (
            <OrderRow key={r.id} r={r} db={db} />
          ))}
        </Table>
      </Section>

      <Section title="Would builders pay again?" note="Asked once after delivery, only to whoever placed the order. Rating and answer go on HCS.">
        {verdicts.length === 0 ? (
          <p className="text-sm text-muted">
            No answers yet. {delivered ? `${delivered} delivered order${delivered === 1 ? " is" : "s are"} waiting for the builder.` : "Nothing has been delivered yet."}
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm">
              <span className="num font-medium">{verdicts.filter((r) => r.verdict!.wouldPay === "yes").length}</span> of <span className="num">{verdicts.length}</span> would order again at the price paid ·{" "}
              <span className="num">{verdicts.filter((r) => r.verdict!.outside).length}</span> from outside builders · average usefulness{" "}
              <span className="num">{(verdicts.reduce((a, r) => a + r.verdict!.rating, 0) / verdicts.length).toFixed(1)}</span>/5
            </p>
            <Table head={["Product", "Builder", "Answer", "Note", "On Hedera"]}>
              {verdicts.map((r) => (
                <tr key={r.id}>
                  <td className={td}>
                    <Link href={`/runs/${r.id}`} className="font-medium underline decoration-line underline-offset-2 hover:decoration-ink">{r.product.name}</Link>
                  </td>
                  <td className={`${td} text-[13px]`}>{r.verdict!.outside ? "outside builder" : <Badge tone="held">team wallet</Badge>}</td>
                  <td className={`${td} num whitespace-nowrap text-[13px]`}>{verdictLine(r.verdict!)}</td>
                  <td className={`${td} max-w-sm text-[13px] text-muted`}>{r.verdict!.note ?? "—"}</td>
                  <td className={td}><HcsLink hcs={r.verdict!.hcs} /></td>
                </tr>
              ))}
            </Table>
          </>
        )}
      </Section>

      <Section title="Human testers" note="Everyone who applied, how screening went, and what happened to their report.">
        {db.applications.length === 0 ? (
          <p className="text-sm text-muted">Nobody has applied yet.</p>
        ) : (
          <Table head={["Account", "Run", "Role", "Paid on", "Screening", "Report", "Payout"]}>
            {[...db.applications].reverse().map((a) => (
              <TesterRow key={a.id} a={a} run={db.runs.find((r) => r.id === a.runId)} report={db.reports.find((r) => r.applicationId === a.id)} />
            ))}
          </Table>
        )}
      </Section>

      <Section title="AI tester passes" note="Claude passes in a fixed role. Billed only when delivered.">
        {ai.length === 0 ? (
          <p className="text-sm text-muted">No AI passes yet.</p>
        ) : (
          <Table head={["Run", "Role", "Status", "Readiness", "Findings", "Pages", "Claude cost", "Billed"]}>
            {[...ai].reverse().map((t) => (
              <AiRow key={t.id} t={t} run={db.runs.find((r) => r.id === t.runId)} />
            ))}
          </Table>
        )}
      </Section>

      <p className="text-sm text-muted">
        Full books with network fees: <Link href="/books" className="underline decoration-line underline-offset-2 hover:decoration-ink">Books</Link>. Operator actions:{" "}
        <Link href="/admin" className="underline decoration-line underline-offset-2 hover:decoration-ink">operator console</Link>.
      </p>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: React.ReactNode; sub: string }) {
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{label}</dt>
      <dd className="num mt-1 text-2xl font-medium tracking-tight">{value}</dd>
      <dd className="mt-0.5 text-xs text-muted">{sub}</dd>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted">{note}</p>
      </div>
      {children}
    </section>
  );
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-card">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-[11px] uppercase tracking-[0.06em] text-muted">
            {head.map((h) => (
              <th key={h} className="whitespace-nowrap px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

const td = "px-4 py-3 align-top";
const when = (iso?: string) => (iso ? `${new Date(iso).toISOString().slice(5, 16).replace("T", " ")} UTC` : "—");

function OrderRow({ r, db }: { r: Run; db: DbShape }) {
  const accepted = db.reports.filter((x) => x.runId === r.id && x.status === "accepted" && x.role === "tester").length;
  const ai = (db.aiTests ?? []).filter((t) => t.runId === r.id);
  const lines = db.ledger.filter((l) => l.runId === r.id);
  const total = (pred: (l: (typeof lines)[number]) => boolean) => lines.filter(pred).reduce((a, l) => a + l.amount, 0);
  const revenue = total((l) => l.kind === "revenue");
  const inference = total((l) => l.kind === "cost" && Boolean(l.mirrored));
  const margin = revenue - total((l) => l.kind === "cost" && !l.mirrored) - inference;
  return (
    <tr>
      <td className={td}>
        <Link href={`/runs/${r.id}`} className="font-medium underline decoration-line underline-offset-2 hover:decoration-ink">
          {r.product.name}
        </Link>
        <div className="num text-xs text-muted">{r.id}</div>
      </td>
      <td className={td}>
        {r.payment ? <AccountLink id={r.payment.payer} /> : <span className="text-muted">not paid</span>}
        {r.payment ? <div className="text-xs text-muted">{r.payment.outside ? "outside builder" : "team wallet"}</div> : null}
      </td>
      <td className={`${td} num whitespace-nowrap text-[13px] text-muted`}>{when(r.createdAt)}</td>
      <td className={td}>
        <StatusBadge s={r.status} />
      </td>
      <td className={`${td} num whitespace-nowrap`}>{r.payment ? <TxLink id={r.payment.txId} label={fmtHbar(r.payment.amount)} /> : <span className="text-muted">{fmtHbar(r.quote.total)} quoted</span>}</td>
      <td className={`${td} whitespace-nowrap text-[13px]`}>
        <span className="num">
          {accepted}/{r.payment?.slots ?? r.testersWanted}
        </span>{" "}
        people
        {ai.length ? (
          <div className="text-muted">
            <span className="num">
              {ai.filter((t) => t.status === "done").length}/{ai.length}
            </span>{" "}
            AI
          </div>
        ) : null}
      </td>
      <td className={`${td} num whitespace-nowrap`}>{fmtHbar(revenue)}</td>
      <td className={`${td} num whitespace-nowrap`}>
        {lines.length ? <span className={margin < 0 ? "text-bad" : ""}>{fmtHbar(margin)}</span> : <span className="text-muted">—</span>}
        {inference ? <div className="text-xs text-muted">Claude {fmtHbar(inference)}</div> : null}
      </td>
      <td className={`${td} num whitespace-nowrap text-muted`}>{r.payment ? fmtHbar(escrowRemaining(db, r.id)) : "—"}</td>
    </tr>
  );
}

function TesterRow({ a, run, report }: { a: Application; run?: Run; report?: Report }) {
  return (
    <tr>
      <td className={td}>
        <AccountLink id={a.account} />
        <div className="num text-xs text-muted">{when(a.createdAt)}</div>
      </td>
      <td className={td}>
        {run ? (
          <Link href={`/runs/${run.id}`} className="underline decoration-line underline-offset-2 hover:decoration-ink">
            {run.product.name}
          </Link>
        ) : (
          "—"
        )}
      </td>
      <td className={`${td} text-[13px]`}>{a.role === "reviewer" ? "Security reviewer" : "Tester"}</td>
      <td className={`${td} text-[13px]`}>{a.payoutRail === "base" ? "Base (USDC)" : "Hedera"}</td>
      <td className={td}>
        <StatusBadge s={a.screening.status} />
        <div className="mt-0.5 max-w-[16rem] text-xs text-muted">{a.screening.status === "rejected" ? a.screening.reasonCode.replaceAll("_", " ") : a.screening.detail}</div>
      </td>
      <td className={td}>
        {report ? (
          <>
            <StatusBadge s={report.status} />
            {report.grade ? <div className="num mt-0.5 text-xs text-muted">score {report.grade.score}</div> : null}
          </>
        ) : (
          <span className="text-[13px] text-muted">{a.screening.status === "accepted" ? "testing" : "—"}</span>
        )}
      </td>
      <td className={`${td} num whitespace-nowrap`}>{report?.payout?.txId ? <TxLink id={report.payout.txId} label={fmtHbar(report.payout.amount)} /> : <span className="text-muted">—</span>}</td>
    </tr>
  );
}

function AiRow({ t, run }: { t: AiTest; run?: Run }) {
  return (
    <tr>
      <td className={td}>
        {run ? (
          <Link href={`/runs/${run.id}`} className="underline decoration-line underline-offset-2 hover:decoration-ink">
            {run.product.name}
          </Link>
        ) : (
          "—"
        )}
        <div className="num text-xs text-muted">{when(t.startedAt ?? t.queuedAt)}</div>
      </td>
      <td className={`${td} text-[13px]`}>{AI_PERSONAS[t.persona].label}</td>
      <td className={td}>
        <Badge tone={t.status === "running" ? "held" : t.status === "done" ? "good" : t.status === "failed" ? "bad" : "neutral"}>{t.status === "done" ? "delivered" : t.status}</Badge>
        {t.error ? <div className="mt-0.5 max-w-[16rem] text-xs text-muted">{t.error}</div> : null}
      </td>
      <td className={`${td} num`}>{t.readiness ?? "—"}</td>
      <td className={`${td} num`}>{t.findings?.length ?? "—"}</td>
      <td className={`${td} num`}>{t.pages?.length ?? "—"}</td>
      <td className={`${td} num whitespace-nowrap`}>{t.costUsd != null ? `$${t.costUsd.toFixed(3)}` : "—"}</td>
      <td className={`${td} num whitespace-nowrap`}>{t.revenue ? fmtHbar(t.revenue) : "—"}</td>
    </tr>
  );
}
