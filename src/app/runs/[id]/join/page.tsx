import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { fmtHbar } from "@/lib/money";
import { loadDb } from "@/lib/view";
import { JoinFlow } from "./join-flow";

type Props = { params: Promise<{ id: string }> };

export default function JoinPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-line/40" />}>
      <Join params={params} />
    </Suspense>
  );
}

async function Join({ params }: Props) {
  const { id } = await params;
  await connection();
  const db = await loadDb();
  const run = db.runs.find((r) => r.id === id);
  if (!run) notFound();
  if (run.status !== "open") {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-semibold">{run.product.name} is not taking testers</h1>
        <p className="mt-2 text-muted">This run is {run.status.replaceAll("_", " ")}. <Link href="/board" className="underline">See open runs</Link>.</p>
      </div>
    );
  }
  return (
    <div className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
      <div>
        <Link href={`/runs/${run.id}`} className="text-sm text-muted hover:text-ink">← {run.product.name}</Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Test {run.product.name}, get paid {fmtHbar(run.quote.testerPayout)}</h1>
        <JoinFlow
          runId={run.id}
          questions={run.questions}
          reviewOpen={Boolean(run.payment?.review)}
          needsTx={run.target.kind !== "none"}
        />
      </div>
      <aside className="space-y-5 text-sm md:pt-10">
        <div>
          <div className="font-medium">Your tasks</div>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-muted">
            {run.tasks.map((t) => <li key={t}>{t}</li>)}
          </ol>
          <a href={run.product.url} target="_blank" rel="noreferrer" className="mt-3 inline-block underline">Open {run.product.name} ↗</a>
        </div>
        <div className="text-muted">
          <div className="font-medium text-ink">How you get paid</div>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            {run.target.kind !== "none" ? <li>Use the product with the <em>same</em> Hedera account you apply with. Nexora checks the Mirror Node for your transaction touching <span className="num text-ink">{run.target.id}</span>.</li> : null}
            <li>Write specific, reproducible observations. Generic or copied text is rejected.</li>
            <li>Instructions aimed at the grader inside a report are detected and cause rejection.</li>
            <li>One payout per account per run, sent to the account you applied with.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
