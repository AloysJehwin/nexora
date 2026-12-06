import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, Label } from "@/components/ui";
import { fmtHbar } from "@/lib/money";
import { loadDb } from "@/lib/view";

export const metadata = { title: "Board — Nexora" };

export default function Board() {
  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Paid testing work</h1>
        <p className="mt-3 text-muted">
          Pick a run, apply with your Hedera account, do the tasks with that same account, and submit an honest report. Accepted
          reports are paid automatically, usually within a minute. The acceptance rules for each run are fixed on HCS before it
          opens.
        </p>
      </div>
      <Suspense fallback={<div className="h-32 animate-pulse rounded-lg bg-line/40" />}>
        <Runs />
      </Suspense>
    </div>
  );
}

async function Runs() {
  await connection();
  const db = await loadDb();
  const open = db.runs.filter((r) => r.status === "open");
  if (open.length === 0) return <p className="text-muted">No open runs right now. Check back soon.</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {open.map((r) => {
        const accepted = db.reports.filter((x) => x.runId === r.id && x.status === "accepted" && x.role === "tester").length;
        return (
          <Card key={r.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-lg font-semibold">{r.product.name}</div>
                <a href={r.product.url} target="_blank" rel="noreferrer" className="text-sm text-muted underline decoration-line">
                  {r.product.url}
                </a>
              </div>
              <div className="text-right">
                <div className="num text-xl font-medium text-accent">{fmtHbar(r.quote.testerPayout)}</div>
                <div className="text-xs text-muted">per accepted report</div>
              </div>
            </div>
            <p className="mt-3 line-clamp-3 text-sm text-muted">{r.product.description}</p>
            <div className="rule-dashed my-4" />
            <div className="flex items-center justify-between text-sm">
              <div>
                <Label>Places</Label>
                <div className="num">{accepted} / {r.payment?.slots ?? 0} filled{r.payment?.review ? " · +1 security reviewer" : ""}</div>
              </div>
              <Link href={`/runs/${r.id}/join`} className="rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-paper hover:bg-ink/85">
                Apply
              </Link>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
