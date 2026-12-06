"use client";

import { useActionState, useState } from "react";
import { verdictAction, type FormState } from "@/app/actions";

const PAY = [
  { value: "yes", label: "Yes, at this price" },
  { value: "cheaper", label: "Only if cheaper" },
  { value: "no", label: "No" },
] as const;

const pill =
  "cursor-pointer select-none rounded-md border border-line bg-card px-3 py-1.5 text-sm transition-colors hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink";

/** "Was it worth it?" Shown only to the browser that placed the order, once the report is delivered. */
export function VerdictForm({ runId, paid }: { runId: string; paid?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(verdictAction, { ok: false });
  const [rating, setRating] = useState(0);
  const [pay, setPay] = useState("");

  if (state.ok) return <p className="text-sm text-accent">Thanks, your answer is recorded.</p>;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="runId" value={runId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset>
          <legend className="text-sm font-medium">How useful was the report?</legend>
          <div className="mt-2 flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={`${pill} num w-10 text-center`}>
                <input type="radio" name="rating" value={n} className="sr-only" onChange={() => setRating(n)} />
                {n}
              </label>
            ))}
          </div>
          <div className="mt-1 flex w-[13.5rem] justify-between text-xs text-muted">
            <span>Not useful</span>
            <span>Very useful</span>
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">Would you order this again{paid ? <> for <span className="num">{paid}</span></> : null}?</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PAY.map((p) => (
              <label key={p.value} className={pill}>
                <input type="radio" name="wouldPay" value={p.value} className="sr-only" onChange={() => setPay(p.value)} />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div>
        <label htmlFor="verdict-note">What should change? (optional)</label>
        <textarea id="verdict-note" name="note" rows={2} maxLength={600} className="mt-1.5" />
      </div>
      {state.error ? <p className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">{state.error}</p> : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={pending || !rating || !pay} className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-ink/85 disabled:opacity-50">
          {pending ? "Saving…" : "Send answer"}
        </button>
        <p className="text-xs text-muted">Your rating and answer are published on Hedera. The note is only shown in Nexora&apos;s signed-in dashboard.</p>
      </div>
    </form>
  );
}
