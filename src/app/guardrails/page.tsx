import { connection } from "next/server";
import { Suspense } from "react";
import { AccountLink, Badge, Card, HcsLink, Label, Stat, TxLink } from "@/components/ui";
import { getBloxchainConfig, getEscrowUsdcBalance, readBloxchainResults, type BloxEvent } from "@/lib/bloxchain/escrow";
import { loadDb } from "@/lib/view";

export const metadata = { title: "Guardrails — Nexora" };

const KIND_LABEL: Record<string, string> = {
  mint: "Governed Account created",
  "configure-guard": "Whitelist applied (USDC only)",
  "configure-roles": "PAYOUT_AGENT role granted",
  "payout-allowed": "Tester payout in USDC",
  "payout-failed": "Tester payout failed",
  "rejected-target": "Agent tried to move WETH",
  "rejected-selector": "Agent tried approve() on USDC",
  "refund-requested": "Refund requested (time-locked)",
  "refund-cancelled": "Refund cancelled before settlement",
  "refund-approved": "Refund settled after the time lock",
  "refund-approve-early-rejected": "Early settlement attempt refused",
};

function tone(ev: BloxEvent): "good" | "bad" | "held" | "neutral" {
  if (ev.kind.startsWith("rejected") || ev.kind.endsWith("rejected") || ev.status === "reverted") return "bad";
  if (ev.outcome === "PENDING") return "held";
  if (ev.status === "success") return "good";
  return "neutral";
}

export default function Guardrails() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-line/40" />}>
      <GuardrailsView />
    </Suspense>
  );
}

async function GuardrailsView() {
  await connection();
  const [results, db] = await Promise.all([readBloxchainResults().catch(() => null), loadDb()]);
  const cfg = getBloxchainConfig();
  const balance = cfg ? await getEscrowUsdcBalance().catch(() => null) : null;
  const published = db.agent.bloxchainPublished ?? {};
  const events = [...(results?.events ?? [])].sort((a, b) => b.at.localeCompare(a.at));
  const allowed = events.filter((e) => e.kind === "payout-allowed" && e.status === "success").length;
  const rejected = events.filter((e) => tone(e) === "bad").length;
  const account = results?.account?.address ?? cfg?.accountAddress;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Guardrails</h1>
        <p className="mt-2 max-w-2xl text-muted">
          USDC payouts on Base Sepolia come from a Bloxchain governed Account, not from a bare agent key. The agent may only call{" "}
          <code className="num text-[13px]">transfer</code> on USDC. Any other token or action is refused by the account on-chain, and
          larger refunds wait behind a time lock where a human can cancel them. Every event below is also posted to Nexora&apos;s HCS
          decisions topic.
        </p>
      </div>

      <Card className="grid gap-6 p-6 sm:grid-cols-4">
        <Stat label="Governed account" value={account ? <AccountLink id={account} /> : "not set"} sub={results?.network.name ?? cfg?.network ?? "Base Sepolia"} />
        <Stat label="Escrow balance" value={balance === null ? "—" : `${balance.toFixed(2)} USDC`} sub={cfg ? `off-chain cap ${cfg.maxPayoutUsdc} USDC per payout` : "account not configured"} />
        <Stat label="Allowed payouts" value={allowed} sub="transfer() on USDC by PAYOUT_AGENT" />
        <Stat label="Rejected on-chain" value={rejected} sub="reverted by the account's guard or RBAC" />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <Label>Who holds what</Label>
          <dl className="mt-3 space-y-2 text-sm">
            <Row k="Owner (human)" v={<AccountLink id={results?.account?.owner} />} />
            <Row k="Broadcaster (agent)" v={<AccountLink id={results?.account?.broadcasters?.[0] ?? cfg?.agentAddress} />} />
            <Row k="Recovery" v={<AccountLink id={results?.account?.recovery} />} />
            <Row k="PAYOUT_AGENT" v={<AccountLink id={results?.policy?.agent ?? cfg?.agentAddress} />} />
            <Row k="Time lock" v={results?.account?.timeLockPeriodSec ? `${results.account.timeLockPeriodSec} s` : "—"} />
          </dl>
        </Card>
        <Card className="p-5">
          <Label>Whitelist</Label>
          {results?.policy?.whitelist && Object.keys(results.policy.whitelist).length ? (
            <ul className="mt-3 space-y-2 text-sm">
              {Object.entries(results.policy.whitelist).map(([fn, targets]) => (
                <li key={fn}>
                  <span className="num text-[13px]">{fn}</span>
                  <div className="mt-0.5 flex flex-wrap gap-2">
                    {targets.length ? targets.map((t) => <AccountLink key={t} id={t} />) : <span className="text-faint">no targets</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted">Not configured yet. Run the Bloxchain setup scripts (docs/bloxchain.md).</p>
          )}
          {results?.policy?.readiness ? (
            <p className="mt-4 text-xs text-muted">
              Readiness: {results.policy.readiness.open ? "open for payouts" : `missing ${results.policy.readiness.missing.join(", ")}`}
            </p>
          ) : null}
        </Card>
        <Card className="p-5">
          <Label>Honest limit</Label>
          <p className="mt-3 text-sm text-muted">
            The account checks <em>which contract</em> and <em>which function</em>, not the amount or recipient. The per-payout cap is
            enforced in Nexora&apos;s code. A stolen agent key could send USDC up to the account balance, but no other token or action, so
            the balance is kept small.
          </p>
        </Card>
      </div>

      <section>
        <h2 className="text-lg font-semibold">On-chain events</h2>
        {events.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No Bloxchain events yet.</p>
        ) : (
          <Card className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">Action</th>
                  <th className="px-4 py-2 font-medium">Actor</th>
                  <th className="px-4 py-2 font-medium">Account decided</th>
                  <th className="px-4 py-2 font-medium">Base Sepolia tx</th>
                  <th className="px-4 py-2 font-medium">Audit</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id} className="border-b border-line/60 last:border-0">
                    <td className="num px-4 py-2 text-[13px] text-muted">{ev.at.slice(0, 16).replace("T", " ")}</td>
                    <td className="px-4 py-2">{KIND_LABEL[ev.kind] ?? ev.label}</td>
                    <td className="px-4 py-2 text-muted">{ev.actor}</td>
                    <td className="px-4 py-2">
                      <Badge tone={tone(ev)}>{ev.outcome}</Badge>
                    </td>
                    <td className="px-4 py-2">
                      <TxLink id={ev.txHash} />
                    </td>
                    <td className="px-4 py-2">
                      <HcsLink hcs={published[ev.id]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
