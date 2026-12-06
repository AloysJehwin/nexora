import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { Card, HcsLink, short } from "@/components/ui";
import { hashscan } from "@/lib/config";
import { loadDb } from "@/lib/view";

type Props = { params: Promise<{ id: string }> };

export default function ReportPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-line/40" />}>
      <ReportView params={params} />
    </Suspense>
  );
}

async function ReportView({ params }: Props) {
  const { id } = await params;
  await connection();
  const db = await loadDb();
  const run = db.runs.find((r) => r.id === id);
  if (!run?.delivery) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/runs/${run.id}`} className="text-sm text-muted hover:text-ink">← run {run.id}</Link>
      <Card className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 text-xs text-muted">
        <span>Proof:</span>
        {run.delivery.fileId ? <a href={hashscan("file", run.delivery.fileId)} target="_blank" rel="noreferrer" className="num underline">HFS {run.delivery.fileId}</a> : null}
        <span className="num">sha256 {short(run.delivery.hash, 16)}</span>
        <HcsLink hcs={run.delivery.hcs} />
      </Card>
      <article className="mt-6 text-[15px]">
        <Markdown source={run.delivery.markdown} />
      </article>
    </div>
  );
}
