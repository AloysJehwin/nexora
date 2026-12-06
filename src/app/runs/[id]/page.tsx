import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Copy } from "@/components/copy";
import { RunWorkflow } from "@/components/run-workflow";
import { TesterRoster } from "@/components/tester-roster";
import { VerdictForm } from "@/components/verdict-form";
import { AccountLink, Badge, Card, Hbar, HcsLink, Label, StatusBadge, TxLink, short } from "@/components/ui";
import { hashscan } from "@/lib/config";
import { fmtHbar, toHbar } from "@/lib/money";
import { escrowRemaining } from "@/lib/agent/pricing";
import { builderCookie, builderKeyMatches, verdictLine } from "@/lib/agent/verdict";
import { agentAccountId, loadDb } from "@/lib/view";
import { workflowSnapshot } from "@/lib/workflow";

type Props = { params: Promise<{ id: string }> };

export default function RunPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-line/40" />}>
      <RunView params={params} />
    </Suspense>
  );
}

async function RunView({ params }: Props) {
  const { id } = await params;
  await connection();
  const db = await loadDb();
  const run = db.runs.find((r) => r.id === id);
  if (!run) notFound();
  const apps = db.applications.filter((a) => a.runId === id);
  const reports = db.reports.filter((r) => r.runId === id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const ledger = db.ledger.filter((l) => l.runId === id);
  const sum = (f: (l: (typeof ledger)[number]) => boolean) => ledger.filter(f).reduce((a, l) => a + l.amount, 0);
  const agentId = agentAccountId();
  const accepted = reports.filter((r) => r.status === "accepted");
  const workflow = workflowSnapshot(db, id)!;
  const aiTests = (db.aiTests ?? []).filter((t) => t.runId === id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{run.product.name}</h1>
            <StatusBadge s={run.status} />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <a href={run.product.url} target="_blank" rel="noreferrer" className="break-all underline decoration-line">{run.product.url}</a>
            <span className="num">{run.id}</span>
            <span>ordered {new Date(run.createdAt).toLocaleString()}</span>
          </div>
        </div>
        {run.status === "open" ? (
          <Link href={`/runs/${run.id}/join`} className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:bg-ink/85">
            Apply as a tester
          </Link>
        ) : null}
      </div>

      {run.status === "refused" ? (
        <Card className="border-bad/30 bg-bad-soft/40 p-5">
          <Label>Order refused at intake</Label>
          <div className="mt-2 font-medium">{run.intake.reasonCode.replaceAll("_", " ")}</div>
          <p className="mt-1 text-sm text-muted">{run.intake.notes}</p>
          <p className="mt-3 text-xs text-muted">No payment was taken. Decided by {run.intake.by === "llm" ? "the intake model, checked by policy" : "policy rules"}.</p>
        </Card>
      ) : null}

      {run.status === "awaiting_payment" ? (
        <Card className="p-6">
          <div className="grid gap-8 md:grid-cols-[1.3fr_1fr]">
            <div>
              <Label>Pay the escrow to open the run</Label>
              <p className="mt-2 text-sm text-muted">Send HBAR from any wallet (HashPack, Blade, an exchange) with this exact memo. The agent detects it on the Mirror Node.</p>
              <dl className="mt-5 space-y-3">
                <PayRow k="Amount" v={`${toHbar(run.quote.total)}`} suffix="HBAR" />
                <PayRow k="To account" v={agentId ?? "agent not configured"} />
                <PayRow k="Memo" v={run.code} />
              </dl>
              <p className="mt-4 text-xs text-muted">Paying less opens fewer tester places. Anything not spent on accepted reports is refunded to the paying account when the run closes.</p>
            </div>
            <div className="rounded-md border border-dashed border-line p-4 text-sm">
              <Label>Quote</Label>
              <div className="mt-3 space-y-1.5">
                {run.testersWanted ? <Line k={`${run.testersWanted} × accepted report`} v={fmtHbar(run.quote.pricePerReport * run.testersWanted)} /> : null}
                {run.quote.aiTesters ? <Line k={`${run.quote.aiTesters} × AI tester pass`} v={fmtHbar((run.quote.aiTesterPrice ?? 0) * run.quote.aiTesters)} /> : null}
                {run.securityReview ? <Line k="Security review" v={fmtHbar(run.quote.reviewPrice)} /> : null}
                <div className="rule-dashed my-2" />
                <Line k="Escrow" v={fmtHbar(run.quote.total)} strong />
                {run.testersWanted > 0 ? <Line k="Tester payout each" v={fmtHbar(run.quote.testerPayout)} /> : null}
                {run.quote.priceMultiplier !== 1 ? <Line k="Adaptive price factor" v={`×${run.quote.priceMultiplier}`} /> : null}
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-muted"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-held" /> waiting for payment…</p>
            </div>
          </div>
        </Card>
      ) : null}

      <TesterRoster run={run} apps={apps} reports={reports} aiTests={aiTests} />

      <RunWorkflow initial={workflow} />

      {run.payment ? (
        <Card className="grid gap-6 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label="Escrow received" value={<Hbar t={run.payment.amount} />} sub={<span>from <AccountLink id={run.payment.payer} /> · <TxLink id={run.payment.txId} label="tx" /></span>} />
          <Fact label="Places filled" value={<span className="num">{accepted.filter((r) => r.role === "tester").length} / {run.payment.slots}</span>} sub={run.payment.review ? "plus one security reviewer" : `${apps.length} applicant(s)`} />
          <Fact label="Escrow remaining" value={<Hbar t={escrowRemaining(db, run.id)} />} sub={run.closesAt && run.status === "open" ? `closes ${new Date(run.closesAt).toLocaleString()}` : run.closedAt ? `closed ${new Date(run.closedAt).toLocaleString()}` : ""} />
          <Fact
            label="Rules committed"
            value={<span className="num text-base">{run.rules ? short(run.rules.hash, 12) : "—"}</span>}
            sub={<HcsLink hcs={run.rules?.hcs} />}
          />
        </Card>
      ) : null}

      {run.adaptive.screeningDepth === "deep" ? (
        <p className="rounded-md bg-held-soft px-4 py-2.5 text-sm text-held">
          Adaptive rule triggered: too many rejected reports, so screening is deep and the price per accepted report is ×{run.adaptive.priceMultiplier}.
        </p>
      ) : null}

      {run.delivery ? (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Label>Delivered report</Label>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                {run.delivery.fileId ? (
                  <a href={hashscan("file", run.delivery.fileId)} target="_blank" rel="noreferrer" className="num underline decoration-line">{run.delivery.fileKind === "receipt" ? "HFS receipt" : "HFS"} {run.delivery.fileId}</a>
                ) : <span className="text-muted">on this page (no HFS file)</span>}
                <span className="num text-muted">sha256 {short(run.delivery.hash, 14)}</span>
                <HcsLink hcs={run.delivery.hcs} />
              </div>
            </div>
            <Link href={`/runs/${run.id}/report`} className="rounded-md border border-line px-3.5 py-2 text-sm font-medium hover:border-ink">Read the report</Link>
          </div>
          <div className="rule-dashed my-4" />
          <div className="grid gap-4 text-sm sm:grid-cols-4">
            <Line k="Revenue" v={fmtHbar(sum((l) => l.kind === "revenue"))} />
            <Line k="Paid to people" v={fmtHbar(sum((l) => l.kind === "cost" && !l.mirrored))} />
            <Line k="Inference (mirrored)" v={fmtHbar(sum((l) => l.kind === "cost" && Boolean(l.mirrored)))} />
            <Line k="Refunded" v={run.refund?.status === "sent" ? fmtHbar(run.refund.amount) : "—"} />
          </div>
          {run.refund?.txId ? <p className="mt-3 text-xs text-muted">Refund to <AccountLink id={run.refund.to} />: <TxLink id={run.refund.txId} /></p> : null}
          {run.verdict ? (
            <>
              <div className="rule-dashed my-4" />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <Label>Builder&apos;s verdict</Label>
                <span className="num">{verdictLine(run.verdict)}</span>
                {run.verdict.outside ? null : <Badge tone="held">team wallet</Badge>}
                <HcsLink hcs={run.verdict.hcs} />
              </div>
            </>
          ) : run.builderKeyHash ? (
            <>
              <div className="rule-dashed my-4" />
              {builderKeyMatches(run, (await cookies()).get(builderCookie(run.id))?.value) ? (
                <>
                  <Label>Was it worth it?</Label>
                  <div className="mt-3">
                    <VerdictForm runId={run.id} paid={sum((l) => l.kind === "revenue") > 0 ? fmtHbar(sum((l) => l.kind === "revenue")) : undefined} />
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">Waiting for the builder&apos;s verdict: one rating and a would-you-pay-again answer, published on Hedera.</p>
              )}
            </>
          ) : null}
        </Card>
      ) : null}

      {run.status !== "refused" ? (
        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="mb-3 font-semibold">Tasks</h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm">
              {run.tasks.map((t) => <li key={t}>{t}</li>)}
            </ol>
            <h2 className="mb-3 mt-6 font-semibold">Proof of use</h2>
            <p className="text-sm text-muted">
              {run.target.kind === "none" ? "No on-chain step: reports are judged on content only." : <>A successful transaction from the tester&apos;s own account touching <span className="num text-ink">{run.target.id}</span> after the run opened.</>}
            </p>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">Applicants</h2>
            {apps.length === 0 ? <p className="text-sm text-muted">None yet.</p> : (
              <Card className="divide-y divide-line text-sm">
                {apps.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                    <AccountLink id={a.account} />
                    <Badge>{a.role}</Badge>
                    <StatusBadge s={a.screening.status} />
                    <span className="text-muted">{a.screening.reasonCode.replaceAll("_", " ")}</span>
                    <span className="ml-auto"><HcsLink hcs={a.hcs} /></span>
                  </div>
                ))}
              </Card>
            )}
          </div>
        </section>
      ) : null}

      {reports.length > 0 ? (
        <section>
          <h2 className="mb-3 font-semibold">Reports and decisions</h2>
          <div className="space-y-3 md:hidden">
            {reports.map((r) => (
              <Card key={r.id} className="space-y-2 p-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span><AccountLink id={r.account} /> <span className="text-xs text-muted">{r.role}</span></span>
                  <StatusBadge s={r.status} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  <span>usage: {r.verification ? r.verification.status.replaceAll("_", " ") : "…"}</span>
                  <span>score: <span className="num text-ink">{r.grade ? r.grade.score : "…"}</span></span>
                  {r.payout ? <span>paid <span className="num text-ink">{fmtHbar(r.payout.amount)}</span></span> : null}
                </div>
                {r.decision ? <p className="text-muted"><span className="text-ink">{r.decision.reasonCode.replaceAll("_", " ")}</span> · {r.decision.detail}</p> : <p className="text-muted">grading…</p>}
                <div className="flex flex-wrap gap-3">
                  {r.payout?.txId ? <TxLink id={r.payout.txId} label="payout tx" /> : null}
                  <HcsLink hcs={r.decision?.hcs} />
                </div>
              </Card>
            ))}
          </div>
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="text-left text-[11px] uppercase tracking-wider text-muted">
                <tr className="border-b border-line">
                  <th className="px-4 py-2.5 font-medium">Tester</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Usage</th>
                  <th className="px-4 py-2.5 font-medium">Score</th>
                  <th className="px-4 py-2.5 font-medium">Reason</th>
                  <th className="px-4 py-2.5 font-medium">Payout</th>
                  <th className="px-4 py-2.5 font-medium">Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reports.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-4 py-3"><AccountLink id={r.account} /><div className="text-xs text-muted">{r.role}</div></td>
                    <td className="px-4 py-3"><StatusBadge s={r.status} /></td>
                    <td className="px-4 py-3">{r.verification ? <><StatusBadge s={r.verification.status} />{r.verification.txId ? <div className="mt-1"><TxLink id={r.verification.txId} /></div> : null}</> : <span className="text-faint">…</span>}</td>
                    <td className="num px-4 py-3">{r.grade ? r.grade.score : "…"}{r.grade?.flags.length ? <div className="text-xs text-bad">{r.grade.flags.join(", ")}</div> : null}</td>
                    <td className="max-w-xs px-4 py-3 text-muted">{r.decision ? <><span className="text-ink">{r.decision.reasonCode.replaceAll("_", " ")}</span><div className="text-xs">{r.decision.detail}</div></> : "grading…"}</td>
                    <td className="px-4 py-3">{r.payout ? <><span className="num">{fmtHbar(r.payout.amount)}</span><div>{r.payout.txId ? <TxLink id={r.payout.txId} /> : r.payout.status}</div>{r.payout.scheduleId ? <div className="num text-xs text-held">schedule {r.payout.scheduleId}</div> : null}</> : <span className="text-faint">—</span>}</td>
                    <td className="px-4 py-3"><HcsLink hcs={r.decision?.hcs} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </section>
      ) : null}
    </div>
  );
}

function PayRow({ k, v, suffix }: { k: string; v: string; suffix?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
      <dt className="w-24 text-sm text-muted">{k}</dt>
      <dd className="num flex min-w-0 items-center gap-2 break-all text-base sm:text-lg">
        {v} {suffix ? <span className="text-sm text-muted">{suffix}</span> : null}
        <Copy value={v} />
      </dd>
    </div>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-muted">{k}</span>
      <span className={`num ${strong ? "font-semibold" : ""}`}>{v}</span>
    </div>
  );
}

function Fact({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-1 text-xl font-medium">{value}</div>
      {sub ? <div className="mt-1 text-xs text-muted">{sub}</div> : null}
    </div>
  );
}
