"use client";

import { useActionState, useState } from "react";
import { createRunAction, type FormState } from "@/app/actions";
import { addDays, DatePicker } from "@/components/date-picker";
import { Select } from "@/components/select";

const PROOF = [
  { value: "hedera-contract", label: "Tester calls my Hedera contract", hint: "Nexora finds the contract call from the tester's own account." },
  { value: "hedera-topic", label: "Tester posts to my HCS topic", hint: "A message from the tester's account on your topic." },
  { value: "hedera-account", label: "Tester sends to my Hedera account", hint: "A transfer from the tester's account to yours." },
  { value: "none", label: "No on-chain step (report only)", hint: "Graded on the report alone. Cheapest to fake, so screening matters more." },
];

export type OrderPrices = { report: number; review: number; ai: number };

const TASKS = `Open the app and connect a Hedera testnet wallet
Complete one core action (e.g. a swap, a mint or a message) with that wallet
Try one thing a new user might get wrong and note what happens`;

const QUESTIONS = `What were you trying to do, and did it work?
Where did you get stuck or confused?
What one change would make you come back?`;

export function NewRunForm({ today, prices }: { today: string; prices: OrderPrices }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createRunAction, { ok: false });
  const [kind, setKind] = useState("hedera-contract");
  const [testers, setTesters] = useState(5);
  const [ai, setAi] = useState("2");
  const [review, setReview] = useState(false);
  const aiCount = Number(ai);
  const total = testers * prices.report + aiCount * prices.ai + (review ? prices.review : 0);
  const parts = [testers ? `${testers} × ${prices.report} ℏ` : "", aiCount ? `${aiCount} × ${prices.ai} ℏ AI` : "", review ? `${prices.review} ℏ review` : ""].filter(Boolean);
  const aiOptions = [
    { value: "0", label: "None", hint: "Human testers only." },
    { value: "1", label: "1 · First-time user", hint: `Can a newcomer tell what this is and how to start? ${prices.ai} ℏ` },
    { value: "2", label: "2 · + Accessibility reviewer", hint: `Adds headings, labels and link text. ${prices.ai * 2} ℏ` },
    { value: "3", label: "3 · + Trust & safety reviewer", hint: `Adds what a cautious crypto user checks. ${prices.ai * 3} ℏ` },
  ];
  return (
    <form action={action} className="mt-8 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="productName">Product name</label>
          <input id="productName" name="productName" required maxLength={80} placeholder="Acme Swap" className="mt-1.5" />
        </div>
        <div>
          <label htmlFor="productUrl">Product URL</label>
          <input id="productUrl" name="productUrl" type="url" required placeholder="https://acme.app" className="mt-1.5" />
        </div>
      </div>
      <div>
        <label htmlFor="description">What it does and who it is for</label>
        <textarea id="description" name="description" required rows={3} maxLength={1500} className="mt-1.5" />
      </div>
      <div className="grid gap-5 sm:grid-cols-[1fr_1fr]">
        <div>
          <label htmlFor="targetKind">On-chain proof of use</label>
          <Select id="targetKind" name="targetKind" value={kind} onChange={setKind} options={PROOF} className="mt-1.5" />
        </div>
        <div>
          <label htmlFor="targetId">Contract / topic / account ID</label>
          <input id="targetId" name="targetId" disabled={kind === "none"} placeholder="0.0.123456" className="mt-1.5 num disabled:opacity-40" />
        </div>
      </div>
      <div>
        <label htmlFor="tasks">Tasks, one per line</label>
        <textarea id="tasks" name="tasks" required rows={4} defaultValue={TASKS} className="mt-1.5" />
      </div>
      <div>
        <label htmlFor="questions">Report questions, one per line</label>
        <textarea id="questions" name="questions" required rows={3} defaultValue={QUESTIONS} className="mt-1.5" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="testers">Human testers</label>
          <input
            id="testers"
            name="testers"
            type="number"
            min={0}
            max={25}
            value={testers}
            onChange={(e) => setTesters(Math.max(0, Math.min(25, Math.round(Number(e.target.value) || 0))))}
            className="mt-1.5 num"
          />
        </div>
        <div>
          <label htmlFor="aiTesters">AI testers</label>
          <Select id="aiTesters" name="aiTesters" value={ai} onChange={setAi} options={aiOptions} className="mt-1.5" />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
        <div>
          <label htmlFor="closesOn">Testing closes</label>
          <div className="mt-1.5">
            <DatePicker
              id="closesOn"
              name="closesOn"
              today={today}
              min={addDays(today, 1)}
              max={addDays(today, 30)}
              defaultValue={addDays(today, 7)}
              presets={[
                { label: "3 days", days: 3 },
                { label: "1 week", days: 7 },
                { label: "2 weeks", days: 14 },
              ]}
            />
          </div>
        </div>
        <label className="flex items-center gap-2.5 pb-2.5 font-normal">
          <input type="checkbox" name="securityReview" checked={review} onChange={(e) => setReview(e.target.checked)} className="h-4 w-4 w-auto accent-ink" />
          Add a security review by a human reviewer
        </label>
      </div>
      {state.error ? <p className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">{state.error}</p> : null}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5">
        <button type="submit" disabled={pending || total === 0} className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-ink/85 disabled:opacity-60">
          {pending ? "Reviewing your order…" : "Get a quote"}
        </button>
        <p className="text-sm text-muted">
          {total === 0 ? (
            "Add at least one human or AI tester."
          ) : (
            <>
              Escrow about <span className="num font-medium text-ink">{total} ℏ</span> <span className="num">({parts.join(" + ")})</span>. You pay only for delivered work.
            </>
          )}
        </p>
      </div>
    </form>
  );
}
