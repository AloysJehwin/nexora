"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { applyAction, submitReportAction, type FormState } from "@/app/actions";
import { Select } from "@/components/select";
import type { Application, Report } from "@/lib/types";

type Status = Pick<Report, "status" | "decision" | "payout" | "verification"> & { score?: number };

export function JoinFlow({ runId, questions, reviewOpen, needsTx }: { runId: string; questions: string[]; reviewOpen: boolean; needsTx: boolean }) {
  const [applied, apply, applying] = useActionState<FormState<Application>, FormData>(applyAction, { ok: false });
  const [submitted, submit, submitting] = useActionState<FormState<Report>, FormData>(submitReportAction, { ok: false });
  const [rail, setRail] = useState("hedera");
  const app = applied.data;

  if (submitted.ok && submitted.data) return <ReportStatus reportId={submitted.data.id} runId={runId} />;

  return (
    <div className="mt-8 space-y-8">
      <form action={apply} className="space-y-4">
        <input type="hidden" name="runId" value={runId} />
        <div className="grid gap-4 sm:grid-cols-[1.3fr_1fr]">
          <div>
            <label htmlFor="account">Your Hedera account ID</label>
            <input id="account" name="account" required placeholder="0.0.123456" className="num mt-1.5" readOnly={Boolean(app)} />
          </div>
          <div>
            <label htmlFor="role">Role</label>
            <Select
              id="role"
              name="role"
              defaultValue="tester"
              disabled={Boolean(app)}
              className="mt-1.5"
              options={[
                { value: "tester", label: "Tester", hint: "Do the tasks and report what happened." },
                ...(reviewOpen ? [{ value: "reviewer", label: "Security reviewer", hint: "Look for vulnerabilities; paid more, graded harder." }] : []),
              ]}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_1.3fr]">
          <div>
            <label htmlFor="payoutRail">Get paid on</label>
            <Select
              id="payoutRail"
              name="payoutRail"
              value={rail}
              onChange={setRail}
              disabled={Boolean(app)}
              className="mt-1.5"
              options={[
                { value: "hedera", label: "Hedera (HBAR)", hint: "To the account you applied with, within about a minute." },
                { value: "base", label: "Base Sepolia (USDC)", hint: "From Nexora's Bloxchain-governed Account to your EVM address." },
              ]}
            />
          </div>
          {rail === "base" ? (
            <div>
              <label htmlFor="evmAddress">EVM address for USDC</label>
              <input id="evmAddress" name="evmAddress" placeholder="0x…" className="num mt-1.5" readOnly={Boolean(app)} />
            </div>
          ) : null}
        </div>
        {!app ? (
          <button type="submit" disabled={applying} className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:bg-ink/85 disabled:opacity-60">
            {applying ? "Screening your account on the Mirror Node…" : "Apply"}
          </button>
        ) : null}
        {applied.error ? <p className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">{applied.error}</p> : null}
      </form>

      {app && app.screening.status === "rejected" ? (
        <div className="rounded-lg border border-bad/30 bg-bad-soft/50 p-5">
          <div className="font-medium text-bad">Not accepted: {app.screening.reasonCode.replaceAll("_", " ")}</div>
          <p className="mt-1 text-sm text-muted">{app.screening.detail}</p>
          <p className="mt-2 text-xs text-muted">This decision and its reason code are published to HCS.</p>
        </div>
      ) : null}

      {app && app.screening.status === "accepted" ? (
        <form action={submit} className="space-y-5 rounded-lg border border-line bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Accepted as {app.role} · {app.screening.detail} Do the tasks, then report.
          </div>
          <input type="hidden" name="runId" value={runId} />
          <input type="hidden" name="account" value={app.account} />
          {questions.map((q, i) => (
            <div key={q}>
              <input type="hidden" name="question" value={q} />
              <label htmlFor={`a${i}`}>{q}</label>
              <textarea id={`a${i}`} name="answer" rows={3} required className="mt-1.5" />
            </div>
          ))}
          <div>
            <label htmlFor="findings">{app.role === "reviewer" ? "Security findings (where, what, severity, fix)" : "Bugs and observations (steps to reproduce, expected vs actual)"}</label>
            <textarea id="findings" name="findings" rows={7} required minLength={40} className="mt-1.5" />
          </div>
          {needsTx ? (
            <div>
              <label htmlFor="interactionTxId">Transaction ID of your interaction <span className="font-normal text-muted">(optional — Nexora also searches)</span></label>
              <input id="interactionTxId" name="interactionTxId" placeholder="0.0.123@1700000000.000000000" className="num mt-1.5" />
            </div>
          ) : null}
          {submitted.error ? <p className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">{submitted.error}</p> : null}
          <button type="submit" disabled={submitting} className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:bg-ink/85 disabled:opacity-60">
            {submitting ? "Submitting…" : "Submit report"}
          </button>
        </form>
      ) : null}
    </div>
  );
}

function ReportStatus({ reportId, runId }: { reportId: string; runId: string }) {
  const [s, setS] = useState<Status | null>(null);
  useEffect(() => {
    let stop = false;
    const poll = async () => {
      const res = await fetch(`/api/reports/${reportId}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as Status;
        if (!stop) setS(data);
        if (data.status === "pending" || data.status === "processing") setTimeout(poll, 2500);
      }
    };
    poll();
    return () => {
      stop = true;
    };
  }, [reportId]);

  const busy = !s || s.status === "pending" || s.status === "processing";
  return (
    <div className="mt-8 rounded-lg border border-line bg-card p-6">
      {busy ? (
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 animate-pulse rounded-full bg-held" />
          <div>
            <div className="font-medium">Report received</div>
            <div className="text-sm text-muted">Checking your on-chain usage, grading against the committed rubric, then deciding payment…</div>
          </div>
        </div>
      ) : (
        <div>
          <div className={`text-lg font-semibold ${s.status === "accepted" ? "text-accent" : s.status === "rejected" ? "text-bad" : "text-held"}`}>
            {s.status === "accepted" ? "Accepted" : s.status === "rejected" ? "Not accepted" : "Held for a human"}
            {typeof s.score === "number" ? <span className="num ml-2 text-base font-normal text-muted">score {s.score}</span> : null}
          </div>
          <p className="mt-1 text-sm text-muted">{s.decision?.reasonCode.replaceAll("_", " ")} — {s.decision?.detail}</p>
          {s.payout?.txId ? <p className="mt-3 text-sm">Payout sent: <span className="num">{s.payout.txId}</span></p> : null}
        </div>
      )}
      <Link href={`/runs/${runId}`} className="mt-5 inline-block text-sm underline">See the run&apos;s public decisions →</Link>
    </div>
  );
}
