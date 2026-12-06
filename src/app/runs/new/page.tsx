import { connection } from "next/server";
import { Suspense } from "react";
import { env } from "@/lib/config";
import { NewRunForm } from "./form";

async function OrderForm() {
  await connection();
  const e = env();
  const today = new Date().toISOString().slice(0, 10);
  return <NewRunForm today={today} prices={{ report: e.PRICE_PER_REPORT_HBAR, review: e.REVIEW_PRICE_HBAR, ai: e.AI_TESTER_PRICE_HBAR }} />;
}

export const metadata = { title: "Order a test run — Nexora" };

export default function NewRun() {
  const e = env();
  return (
    <div className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Order a test run</h1>
        <p className="mt-3 max-w-xl text-muted">
          Describe your product and what testers should do. Nexora reviews the order, quotes a price, and opens the run as soon
          as your escrow payment lands. Testers who interact with your product on Hedera are verified on-chain.
        </p>
        <Suspense fallback={<div className="mt-8 h-[640px] animate-pulse rounded-lg bg-line/40" />}>
          <OrderForm />
        </Suspense>
      </div>
      <aside className="space-y-4 text-sm text-muted md:pt-16">
        <p>
          <span className="font-medium text-ink">What Nexora refuses.</span> Tasks that make testers pay you or your agent (that
          would recycle your own money as revenue), and paid posting, likes, votes or reviews.
        </p>
        <p>
          <span className="font-medium text-ink">How you pay.</span> After the quote you send HBAR from any wallet with a memo code.
          The agent watches the Mirror Node and opens the run within seconds.
        </p>
        <p>
          <span className="font-medium text-ink">AI and human testers.</span> AI testers start the moment your escrow lands and
          read your public pages in a set role. People test the real flows. One report merges both.
        </p>
        <p>
          <span className="font-medium text-ink">What you get.</span> A ranked report with its hash on HCS and a receipt on Hedera File
          Service, and a refund of every unused slot. Base price: <span className="num">{e.PRICE_PER_REPORT_HBAR} ℏ</span> per accepted
          report.
        </p>
      </aside>
    </div>
  );
}
