"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { StageView } from "@/lib/agent/trail";
import type { TrailEvent, TrailVia } from "@/lib/types";
import type { WorkflowSnapshot } from "@/lib/workflow";

/**
 * The live workflow of a run: what the agent is doing right now, every background step it has
 * taken, which system did each one (Claude, the policy engine, Hedera, Bloxchain), what it cost
 * and the on-chain proof. Polls the trail endpoint while the run is live.
 */

const VIA: Record<TrailVia, { label: string; dot: string }> = {
  builder: { label: "Builder", dot: "bg-faint" },
  tester: { label: "Tester", dot: "bg-faint" },
  operator: { label: "Human operator", dot: "bg-faint" },
  agent: { label: "Nexora agent", dot: "bg-ink" },
  policy: { label: "Policy engine", dot: "bg-ink" },
  claude: { label: "Claude", dot: "bg-claude" },
  mirror: { label: "Mirror Node", dot: "bg-hedera" },
  hcs: { label: "Hedera HCS", dot: "bg-hedera" },
  hfs: { label: "Hedera HFS", dot: "bg-hedera" },
  hedera: { label: "HBAR transfer", dot: "bg-hedera" },
  bloxchain: { label: "Bloxchain · Base", dot: "bg-base" },
};

const STAGE_LABEL: Record<TrailEvent["stage"], string> = {
  order: "Brief",
  intake: "Intake",
  quote: "Quote",
  escrow: "Escrow",
  commit: "Rules",
  recruit: "Recruit",
  test: "Verify & grade",
  pay: "Payout",
  deliver: "Delivery",
  settle: "Settle",
};

type Filter = "all" | "money" | "hedera" | "claude";
const HEDERA: TrailVia[] = ["mirror", "hcs", "hfs", "hedera"];

function matches(e: TrailEvent, f: Filter): boolean {
  if (f === "money") return Boolean(e.money);
  if (f === "hedera") return e.via.some((v) => HEDERA.includes(v));
  if (f === "claude") return e.via.includes("claude");
  return true;
}

const hbar = (t: number, digits = 2) => `${(t / 1e8).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, 4) })} ℏ`;
/** Before hydration, render a stable UTC time so server and browser agree; then switch to local time. */
const clock = (iso: string, local: boolean) =>
  local ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) : `${iso.slice(11, 19)} UTC`;
function took(ms: number): string {
  if (ms < 1000) return `${Math.max(1, Math.round(ms))} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  return `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`;
}
const short = (id: string, keep = 10) => (id.length > keep + 6 ? `${id.slice(0, keep)}…${id.slice(-4)}` : id);

export function RunWorkflow({ initial }: { initial: WorkflowSnapshot }) {
  const router = useRouter();
  const [snap, setSnap] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [now, setNow] = useState(() => new Date(initial.at).getTime());
  // False during server render and hydration, true afterwards: local times only after hydration.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef(new Set(initial.events.map((e) => e.id)));
  const signature = useRef(sig(initial));

  useEffect(() => {
    if (!snap.live) return;
    let stop = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/runs/${snap.runId}/trail`, { cache: "no-store" });
        if (!res.ok || stop) return;
        const next = (await res.json()) as WorkflowSnapshot;
        const added = next.events.filter((e) => !seen.current.has(e.id)).map((e) => e.id);
        added.forEach((id) => seen.current.add(id));
        if (added.length) {
          setFresh(new Set(added));
          setTimeout(() => setFresh(new Set()), 2600);
        }
        setSnap(next);
        const s = sig(next);
        if (s !== signature.current) {
          signature.current = s;
          router.refresh(); // keep the server-rendered cards (payment, reports) in step with the log
        }
      } catch {
        /* network blip: try again on the next tick */
      }
    };
    const t = setInterval(poll, 2000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [snap.live, snap.runId, router]);

  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    if (!snap.events.some((e) => e.status === "active")) return () => clearTimeout(first);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [snap.events]);

  const active = useMemo(() => snap.events.filter((e) => e.status === "active"), [snap.events]);
  const shown = useMemo(() => snap.events.filter((e) => matches(e, filter)), [snap.events, filter]);
  const counts = useMemo(
    () => ({ all: snap.events.length, money: snap.events.filter((e) => matches(e, "money")).length, hedera: snap.events.filter((e) => matches(e, "hedera")).length, claude: snap.events.filter((e) => matches(e, "claude")).length }),
    [snap.events],
  );

  return (
    <section className="space-y-5" aria-label="Live workflow">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">What the agent is doing</h2>
          <p className="mt-1 text-sm text-muted">Every background step for this run, as it happens, with the system that did it and the proof.</p>
        </div>
        <LiveBadge live={snap.live} at={snap.at} now={now} />
      </div>

      <Stages stages={snap.stages} />

      {active.length ? (
        <div className="space-y-2">
          {active.map((e) => (
            <div key={e.id} className="flex items-start gap-3 rounded-lg border border-held/30 bg-held-soft/60 px-4 py-3">
              <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-held opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-held" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">
                  <span className="text-held">Now · </span>
                  {e.title}
                </div>
                {e.detail ? <p className="mt-0.5 text-[13px] text-muted">{e.detail}</p> : null}
              </div>
              <span className="num shrink-0 text-xs text-held">{took(now - new Date(e.ts).getTime())}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1">
            {(["all", "money", "hedera", "claude"] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${filter === f ? "border-ink bg-ink text-paper" : "border-line bg-card text-muted hover:border-ink hover:text-ink"}`}
              >
                {f === "all" ? "All steps" : f === "money" ? "Money" : f === "hedera" ? "On Hedera" : "Claude"} <span className="num opacity-70">{counts[f]}</span>
              </button>
            ))}
          </div>
          <ol className="relative">
            {shown.map((e, i) => (
              <Step key={e.id} e={e} prev={shown[i - 1]} last={i === shown.length - 1} network={snap.network} fresh={fresh.has(e.id)} now={now} local={mounted} />
            ))}
            {shown.length === 0 ? <li className="py-6 text-sm text-muted">No steps of this kind yet.</li> : null}
          </ol>
          {snap.rebuilt ? <p className="mt-3 text-xs text-faint">This run predates the live log, so its steps were rebuilt from the run&apos;s records and on-chain references.</p> : null}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <MoneyPanel snap={snap} />
          <UsagePanel snap={snap} />
        </aside>
      </div>
    </section>
  );
}

const noSubscribe = () => () => {};

function sig(s: WorkflowSnapshot): string {
  const last = s.events[s.events.length - 1];
  return `${s.status}|${s.events.length}|${last?.id}:${last?.status}|${s.events.filter((e) => e.status === "active").length}`;
}

function LiveBadge({ live, at, now }: { live: boolean; at: string; now: number }) {
  if (!live) return <span className="rounded-full border border-line bg-card px-2.5 py-1 text-xs text-muted">Finished · final log</span>;
  const ago = Math.max(0, Math.round((now - new Date(at).getTime()) / 1000));
  return (
    <span className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
      </span>
      Live{ago > 3 ? <span className="num font-normal opacity-80"> · {ago}s ago</span> : null}
    </span>
  );
}

function Stages({ stages }: { stages: StageView[] }) {
  const done = stages.filter((s) => s.state === "done").length;
  return (
    <div className="rounded-lg border border-line bg-card p-4">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/70">
          <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${(done / stages.length) * 100}%` }} />
        </div>
        <span className="num text-xs text-muted">{done}/{stages.length} stages</span>
      </div>
      <ol className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4 lg:grid-cols-8">
        {stages.map((s, i) => (
          <li key={s.key} className="flex min-w-0 gap-2.5 lg:flex-col lg:gap-2">
            <StageDot state={s.state} n={i + 1} />
            <div className="min-w-0">
              <div className={`text-[13px] font-medium leading-tight ${s.state === "pending" || s.state === "skipped" ? "text-faint" : ""}`}>{s.label}</div>
              <div className={`mt-0.5 line-clamp-2 text-[11px] leading-snug lg:truncate ${s.state === "failed" ? "text-bad" : s.state === "active" ? "text-held" : "text-muted"}`} title={s.note}>{s.note}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StageDot({ state, n }: { state: StageView["state"]; n: number }) {
  const base = "num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold";
  if (state === "done") return <span className={`${base} bg-accent text-paper`} aria-label="done">✓</span>;
  if (state === "failed") return <span className={`${base} bg-bad text-paper`} aria-label="failed">✕</span>;
  if (state === "active")
    return (
      <span className="relative flex h-6 w-6 shrink-0" aria-label="in progress">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-held opacity-30" />
        <span className={`${base} relative border-2 border-held bg-held-soft text-held`}>{n}</span>
      </span>
    );
  return <span className={`${base} border border-dashed border-line text-faint`} aria-label={state}>{state === "skipped" ? "–" : n}</span>;
}

function Step({ e, prev, last, network, fresh, now, local }: { e: TrailEvent; prev?: TrailEvent; last: boolean; network: string; fresh: boolean; now: number; local: boolean }) {
  const newStage = !prev || prev.stage !== e.stage;
  const tone =
    e.status === "done" ? "bg-accent" : e.status === "active" ? "bg-held" : e.status === "failed" ? "bg-bad" : e.status === "warn" ? "bg-held" : "bg-faint";
  const duration = e.endedAt ? new Date(e.endedAt).getTime() - new Date(e.ts).getTime() : e.status === "active" ? now - new Date(e.ts).getTime() : null;
  return (
    <li className={`relative flex gap-3 pb-4 ${fresh ? "trail-fresh" : ""}`}>
      {!last ? <span className="absolute left-[5px] top-4 bottom-0 w-px bg-line" aria-hidden /> : null}
      <span className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-paper ${tone} ${e.status === "active" ? "animate-pulse" : ""}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {newStage ? <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">{STAGE_LABEL[e.stage]}</span> : null}
          <span className="num text-[11px] text-faint" suppressHydrationWarning>{clock(e.ts, local)}</span>
          {duration !== null && duration >= 1 ? <span className="num text-[11px] text-faint">· {e.status === "active" ? "running " : ""}{took(duration)}</span> : null}
        </div>
        <div className={`mt-0.5 text-sm font-medium leading-snug ${e.status === "failed" ? "text-bad" : ""}`}>{e.title}</div>
        {e.detail ? <p className="mt-0.5 text-[13px] leading-snug text-muted">{e.detail}</p> : null}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {e.via.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded border border-line bg-card px-1.5 py-0.5 text-[11px] text-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${VIA[v].dot}`} />
              {VIA[v].label}
            </span>
          ))}
          {e.money ? <MoneyChip m={e.money} /> : null}
          <Proof e={e} network={network} />
        </div>
      </div>
    </li>
  );
}

function MoneyChip({ m }: { m: NonNullable<TrailEvent["money"]> }) {
  if (m.flow === "cost" && m.usd) {
    return <span className="num rounded bg-bad-soft px-1.5 py-0.5 text-[11px] text-bad">−${m.usd.toFixed(4)} {m.label ?? "cost"}</span>;
  }
  const styles = {
    in: "bg-line/60 text-ink",
    revenue: "bg-accent-soft text-accent",
    out: "bg-line/60 text-ink",
    refund: "bg-held-soft text-held",
    cost: "bg-bad-soft text-bad",
  } as const;
  const sign = m.flow === "in" || m.flow === "revenue" ? "+" : m.flow === "refund" ? "↩ " : "−";
  return <span className={`num rounded px-1.5 py-0.5 text-[11px] ${styles[m.flow]}`}>{sign}{hbar(m.amount)}{m.label ? ` ${m.label}` : ""}</span>;
}

function Proof({ e, network }: { e: TrailEvent; network: string }) {
  const r = e.refs;
  if (!r) return null;
  const hs = (kind: string, id: string) => `https://hashscan.io/${network}/${kind}/${encodeURIComponent(id)}`;
  const link = "num text-[11px] text-muted underline decoration-line underline-offset-2 hover:text-ink";
  return (
    <>
      {r.hcs ? <a className={link} href={hs("topic", r.hcs.topicId)} target="_blank" rel="noreferrer">HCS {r.hcs.topicId} #{r.hcs.sequence}</a> : null}
      {r.txId ? (
        <a className={link} href={r.url ?? (r.txId.startsWith("0x") ? `https://sepolia.basescan.org/tx/${r.txId}` : hs("transaction", r.txId))} target="_blank" rel="noreferrer">
          tx {short(r.txId, 12)}
        </a>
      ) : null}
      {r.fileId ? <a className={link} href={hs("file", r.fileId)} target="_blank" rel="noreferrer">file {r.fileId}</a> : null}
      {r.hash && !r.hcs && !r.fileId ? <span className="num text-[11px] text-faint">sha256 {r.hash.slice(0, 12)}…</span> : null}
    </>
  );
}

function MoneyPanel({ snap }: { snap: WorkflowSnapshot }) {
  const m = snap.money;
  const base = Math.max(m.escrow, 1);
  const seg = [
    { label: "Paid to testers", v: m.payouts, cls: "bg-ink" },
    { label: "Claude inference", v: m.inference, cls: "bg-claude" },
    { label: "Nexora margin", v: Math.max(0, m.margin), cls: "bg-accent" },
    { label: "Refunded", v: m.refunded, cls: "bg-held" },
    { label: "Still in escrow", v: Math.max(0, m.held), cls: "bg-line" },
  ];
  return (
    <div className="rounded-lg border border-line bg-card p-4">
      <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">Where the money goes</div>
      {m.escrow === 0 ? (
        <p className="mt-2 text-sm text-muted">{snap.status === "refused" ? "Nothing was charged: the brief was refused before payment." : "No escrow yet. Once it lands, every HBAR is tracked here."}</p>
      ) : (
        <>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-line/50">
            {seg.map((s) => (s.v > 0 ? <div key={s.label} className={`${s.cls} transition-all duration-700`} style={{ width: `${(s.v / base) * 100}%` }} title={`${s.label}: ${hbar(s.v)}`} /> : null))}
          </div>
          <dl className="mt-3 space-y-1.5 text-[13px]">
            <Row k="Escrow received" v={hbar(m.escrow)} strong />
            {seg.map((s) => {
              const loss = s.label === "Nexora margin" && m.margin < 0;
              return (
                <div key={s.label} className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-muted"><span className={`h-2 w-2 rounded-sm ${loss ? "bg-bad" : s.cls}`} />{loss ? "Nexora loss" : s.label}</dt>
                  <dd className={`num ${loss ? "text-bad" : ""}`}>{loss ? hbar(m.margin, 4) : hbar(s.v, s.label === "Claude inference" ? 4 : 2)}</dd>
                </div>
              );
            })}
          </dl>
          <div className="rule-dashed my-3" />
          <Row k="Revenue (accepted work)" v={hbar(m.revenue)} />
          <p className="mt-2 text-[11px] leading-snug text-faint">Escrow is a liability. Only accepted reports become revenue; the rest goes back to the payer.</p>
        </>
      )}
    </div>
  );
}

function UsagePanel({ snap }: { snap: WorkflowSnapshot }) {
  const u = snap.usage;
  const rows: [string, string, string][] = [
    ["Hedera HCS messages", String(u.hcsMessages), "bg-hedera"],
    ["Mirror Node checks", String(u.mirrorChecks), "bg-hedera"],
    ["HBAR transfers", String(u.transfers), "bg-hedera"],
    ["HFS files", String(u.files), "bg-hedera"],
    ["Claude calls", u.claudeCalls ? `${u.claudeCalls} · $${u.claudeUsd.toFixed(4)}` : "0", "bg-claude"],
    ["Bloxchain USDC payouts", String(u.baseTransfers), "bg-base"],
  ];
  return (
    <div className="rounded-lg border border-line bg-card p-4">
      <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">Services this run used</div>
      <dl className="mt-3 space-y-1.5 text-[13px]">
        {rows.map(([k, v, dot]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-muted"><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{k}</dt>
            <dd className="num">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[13px]">
      <span className="text-muted">{k}</span>
      <span className={`num ${strong ? "font-semibold" : ""}`}>{v}</span>
    </div>
  );
}
