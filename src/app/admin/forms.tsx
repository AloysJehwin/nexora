"use client";

import { useActionState, useState } from "react";
import { adminAction, type FormState } from "@/app/actions";

type Held = { id: string; runId: string; account: string; role: string; reason: string; amount: string };

export function AdminForms({ held, open }: { held: Held[]; open: { id: string; name: string }[] }) {
  const [token, setToken] = useState("");
  const [state, action, pending] = useActionState<FormState, FormData>(adminAction, { ok: false });
  const Btn = ({ op, label, extra }: { op: string; label: string; extra?: Record<string, string> }) => (
    <form action={action} className="inline">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="op" value={op} />
      {Object.entries(extra ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button disabled={pending || !token} className="rounded-md border border-line bg-card px-3 py-1.5 text-sm hover:border-ink disabled:opacity-50">{label}</button>
    </form>
  );
  return (
    <div className="space-y-6">
      <div className="max-w-sm">
        <label htmlFor="token">Operator token</label>
        <input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} className="mt-1.5" />
      </div>
      {state.error ? <p className="text-sm text-bad">{state.error}</p> : state.ok ? <p className="text-sm text-accent">Done.</p> : null}
      <div className="flex gap-2"><Btn op="tick" label="Run agent tick now" /></div>
      <div>
        <h2 className="mb-2 font-semibold">Held payouts</h2>
        {held.length === 0 ? <p className="text-sm text-muted">Nothing held.</p> : held.map((h) => (
          <div key={h.id} className="flex items-center gap-3 border-b border-line py-2 text-sm">
            <span className="num">{h.account}</span><span>{h.role}</span><span className="text-muted">{h.reason}</span><span className="num">{h.amount}</span>
            <span className="ml-auto"><Btn op="approve" label="Approve and pay" extra={{ reportId: h.id }} /></span>
          </div>
        ))}
      </div>
      <div>
        <h2 className="mb-2 font-semibold">Open runs</h2>
        {open.map((r) => (
          <div key={r.id} className="flex items-center gap-3 border-b border-line py-2 text-sm">
            <span>{r.name}</span><span className="num text-muted">{r.id}</span>
            <span className="ml-auto"><Btn op="close" label="Close, deliver and refund" extra={{ runId: r.id }} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}
