import { hashscan } from "@/lib/config";
import { fmtHbar } from "@/lib/money";
import type { HcsRef, Tinybar } from "@/lib/types";

export function short(id: string, keep = 10): string {
  return id.length > keep + 6 ? `${id.slice(0, keep)}…${id.slice(-4)}` : id;
}

export function TxLink({ id, label }: { id?: string; label?: string }) {
  if (!id) return <span className="text-faint">—</span>;
  const href = id.startsWith("0x")
    ? `https://sepolia.basescan.org/tx/${id}`
    : hashscan("transaction", id);
  return (
    <a href={href} target="_blank" rel="noreferrer" className="num text-[13px] underline decoration-line underline-offset-2 hover:decoration-ink">
      {label ?? short(id)}
    </a>
  );
}

export function AccountLink({ id }: { id?: string }) {
  if (!id) return <span className="text-faint">—</span>;
  const href = id.startsWith("0x") ? `https://sepolia.basescan.org/address/${id}` : hashscan("account", id);
  return (
    <a href={href} target="_blank" rel="noreferrer" className="num text-[13px] underline decoration-line underline-offset-2 hover:decoration-ink">
      {short(id, 12)}
    </a>
  );
}

export function HcsLink({ hcs }: { hcs?: HcsRef | null }) {
  if (!hcs) return <span className="text-faint text-xs">not on HCS</span>;
  return (
    <a href={hashscan("topic", hcs.topicId)} target="_blank" rel="noreferrer" className="num text-[12px] text-muted underline decoration-line underline-offset-2 hover:text-ink">
      HCS {hcs.topicId} #{hcs.sequence}
    </a>
  );
}

export function Hbar({ t, className = "" }: { t: Tinybar; className?: string }) {
  return <span className={`num ${className}`}>{fmtHbar(t)}</span>;
}

const tones = {
  good: "bg-accent-soft text-accent",
  held: "bg-held-soft text-held",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-line/60 text-ink",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide ${tones[tone]}`}>{children}</span>;
}

export function statusTone(s: string): keyof typeof tones {
  if (["open", "accepted", "verified", "sent", "passed", "closed"].includes(s)) return "good";
  if (["awaiting_payment", "pending", "processing", "escalated", "scheduled", "closing"].includes(s)) return "held";
  if (["refused", "rejected", "failed", "not_found", "cancelled"].includes(s)) return "bad";
  return "neutral";
}

export function StatusBadge({ s }: { s: string }) {
  return <Badge tone={statusTone(s)}>{s.replaceAll("_", " ")}</Badge>;
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-lg border border-line bg-card ${className}`}>{children}</div>;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{children}</div>;
}

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="num mt-1 text-2xl font-medium tracking-tight">{value}</div>
      {sub ? <div className="mt-0.5 text-xs text-muted">{sub}</div> : null}
    </div>
  );
}
