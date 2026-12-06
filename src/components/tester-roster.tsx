import { AI_PERSONAS } from "@/lib/agent/ai-testers";
import { hashscan } from "@/lib/config";
import { fmtHbar } from "@/lib/money";
import type { AiTest, Application, Report, Run } from "@/lib/types";

type Tone = "live" | "good" | "held" | "bad" | "idle";

const toneStyle: Record<Tone, string> = {
  live: "bg-held-soft text-held",
  good: "bg-accent-soft text-accent",
  held: "bg-held-soft text-held",
  bad: "bg-bad-soft text-bad",
  idle: "bg-line/50 text-muted",
};

const sevStyle = { low: "text-muted", medium: "text-held", high: "text-bad", critical: "text-bad font-semibold" } as const;

/** Everyone testing this run, AI and human, with what each is doing right now. */
export function TesterRoster({ run, apps, reports, aiTests }: { run: Run; apps: Application[]; reports: Report[]; aiTests: AiTest[] }) {
  if (!run.payment) return null;
  const host = new URL(run.product.url).hostname;
  const working = aiTests.filter((t) => t.status === "running").length + apps.filter((a) => a.screening.status === "accepted" && !reports.some((r) => r.applicationId === a.id)).length;

  return (
    <section aria-labelledby="roster-h">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="roster-h" className="text-lg font-semibold tracking-tight">Who is testing</h2>
        <p className="text-sm text-muted">
          {aiTests.length} AI · {apps.length} {apps.length === 1 ? "person" : "people"}
          {working ? <span className="text-held"> · {working} working now</span> : null}
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Group title="AI testers" note={`Start the moment escrow lands. Read ${host} only.`}>
          {aiTests.length === 0 ? (
            <Empty>No AI testers on this run.</Empty>
          ) : (
            aiTests.map((t) => <AiRow key={t.id} t={t} host={host} />)
          )}
        </Group>
        <Group title="Human testers" note={`${run.payment.slots} paid place(s). Usage verified on Hedera.`}>
          {apps.length === 0 ? (
            <Empty>{run.status === "open" ? "No applicants yet. The run is on the board." : "Nobody applied."}</Empty>
          ) : (
            apps.map((a) => <HumanRow key={a.id} a={a} report={reports.find((r) => r.applicationId === a.id)} />)
          )}
        </Group>
      </div>
    </section>
  );
}

function Group({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line px-4 py-2.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-muted">{note}</span>
      </div>
      <ul className="divide-y divide-line">{children}</ul>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <li className="px-4 py-5 text-sm text-muted">{children}</li>;
}

function Pill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${toneStyle[tone]}`}>
      {tone === "live" ? (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-held opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-held" />
        </span>
      ) : null}
      {children}
    </span>
  );
}

function AiRow({ t, host }: { t: AiTest; host: string }) {
  const p = AI_PERSONAS[t.persona];
  const state: [Tone, string] =
    t.status === "running"
      ? ["live", `reading ${host}`]
      : t.status === "done"
        ? ["good", `readiness ${t.readiness}/100`]
        : t.status === "failed"
          ? ["bad", "could not finish · not charged"]
          : t.status === "cancelled"
            ? ["idle", "cancelled · refunded"]
            : ["idle", "queued"];
  const findings = t.findings ?? [];
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md bg-claude/10 text-claude" aria-hidden>
          <svg viewBox="0 0 16 16" className="h-4 w-4">
            <path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2.1 2.1M10.5 10.5l2.1 2.1M3.4 12.6l2.1-2.1M10.5 5.5l2.1-2.1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="font-medium">{p.label}</span>
            <Pill tone={state[0]}>{state[1]}</Pill>
          </div>
          <p className={`mt-0.5 text-[13px] leading-snug text-muted ${t.status === "done" ? "line-clamp-3" : ""}`}>{t.status === "done" ? t.summary : t.status === "failed" ? t.error : p.short}</p>
          {t.status === "done" && findings.length ? (
            <details className="group mt-2">
              <summary className="cursor-pointer list-none text-[13px] text-ink underline decoration-line underline-offset-2 hover:decoration-ink [&::-webkit-details-marker]:hidden">
                {findings.length} finding{findings.length === 1 ? "" : "s"} from {t.pages?.length ?? 0} page{t.pages?.length === 1 ? "" : "s"}
                {t.revenue ? <span className="num text-muted no-underline"> · billed {fmtHbar(t.revenue)}</span> : null}
              </summary>
              <p className="mt-2 text-[13px] leading-snug text-muted">{t.summary}</p>
              <ul className="mt-2 space-y-1.5">
                {findings.map((f, i) => (
                  <li key={i} className="text-[13px] leading-snug">
                    <span className={`num mr-1.5 text-[11px] uppercase ${sevStyle[f.severity]}`}>{f.severity}</span>
                    {f.title}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function HumanRow({ a, report }: { a: Application; report?: Report }) {
  const state: [Tone, string] =
    a.screening.status === "rejected"
      ? ["bad", `turned away · ${a.screening.reasonCode.replaceAll("_", " ")}`]
      : !report
        ? ["live", "testing now"]
        : report.status === "pending" || report.status === "processing"
          ? ["live", "report being graded"]
          : report.status === "accepted"
            ? ["good", `accepted · score ${report.grade?.score ?? "—"}`]
            : report.status === "escalated"
              ? ["held", "held for the operator"]
              : ["bad", `report rejected · ${report.decision?.reasonCode.replaceAll("_", " ") ?? ""}`];
  const detail =
    a.screening.status === "rejected"
      ? a.screening.detail
      : report?.payout?.status === "sent"
        ? `Paid ${fmtHbar(report.payout.amount)}${report.payout.rail === "base" ? " in USDC on Base" : ""}.`
        : report?.decision
          ? report.decision.detail
          : `Applied ${new Date(a.createdAt).toUTCString().slice(5, 22)} UTC as ${a.role === "reviewer" ? "security reviewer" : "tester"}, paid on ${a.payoutRail === "base" ? "Base" : "Hedera"}.`;
  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="num mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-[11px] font-medium text-muted ring-1 ring-line" aria-hidden>
          {a.account.slice(-2)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <a href={hashscan("account", a.account)} target="_blank" rel="noreferrer" className="num text-[14px] font-medium underline decoration-line underline-offset-2 hover:decoration-ink">
              {a.account}
            </a>
            <Pill tone={state[0]}>{state[1]}</Pill>
          </div>
          <p className="mt-0.5 text-[13px] leading-snug text-muted">{detail}</p>
        </div>
      </div>
    </li>
  );
}
