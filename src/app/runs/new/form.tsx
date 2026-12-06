"use client";

import { useActionState, useState } from "react";
import { createRunAction, type FormState } from "@/app/actions";

const TASKS = `Open the app and connect a Hedera testnet wallet
Complete one core action (e.g. a swap, a mint or a message) with that wallet
Try one thing a new user might get wrong and note what happens`;

const QUESTIONS = `What were you trying to do, and did it work?
Where did you get stuck or confused?
What one change would make you come back?`;

export function NewRunForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createRunAction, { ok: false });
  const [kind, setKind] = useState("hedera-contract");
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
          <select id="targetKind" name="targetKind" value={kind} onChange={(e) => setKind(e.target.value)} className="mt-1.5">
            <option value="hedera-contract">Tester calls my Hedera contract</option>
            <option value="hedera-topic">Tester posts to my HCS topic</option>
            <option value="hedera-account">Tester sends to my Hedera account</option>
            <option value="none">No on-chain step (report only)</option>
          </select>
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
      <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
        <div>
          <label htmlFor="testers">Testers wanted</label>
          <input id="testers" name="testers" type="number" min={1} max={25} defaultValue={5} className="mt-1.5 num" />
        </div>
        <label className="flex items-center gap-2.5 font-normal">
          <input type="checkbox" name="securityReview" className="h-4 w-4 w-auto accent-ink" />
          Add a security review by a human reviewer
        </label>
      </div>
      {state.error ? <p className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-ink/85 disabled:opacity-60">
        {pending ? "Reviewing your order…" : "Get a quote"}
      </button>
    </form>
  );
}
