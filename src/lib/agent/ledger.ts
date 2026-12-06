import { env } from "../config";
import { publishSafe } from "../hedera/hcs";
import { toHbar } from "../money";
import { mutate, newId } from "../store";
import type { DbShape, LedgerEntry } from "../types";

/**
 * Record ledger lines locally, then publish each to the HCS `ledger` topic.
 * HCS publication happens outside the store lock; its reference is written back after.
 */
export async function recordLedger(lines: Omit<LedgerEntry, "id" | "ts">[]): Promise<LedgerEntry[]> {
  const entries = await mutate((db) => {
    const created = lines.map((l) => ({ ...l, id: newId("l"), ts: new Date().toISOString() }));
    db.ledger.push(...created);
    return created;
  });
  for (const entry of entries) {
    const hcs = await publishSafe("ledger", `ledger.${entry.kind}`, {
      id: entry.id,
      run: entry.runId,
      cat: entry.category,
      hbar: toHbar(entry.amount),
      tx: entry.txId,
      cp: entry.counterparty,
      mirrored: entry.mirrored || undefined,
      usd: entry.usd,
      note: entry.note.slice(0, 160),
    });
    if (hcs) {
      entry.hcs = hcs;
      await mutate((db) => {
        const l = db.ledger.find((x) => x.id === entry.id);
        if (l) l.hcs = hcs;
      });
    }
  }
  return entries;
}

export interface Books {
  escrowIn: number;
  revenue: number;
  refunds: number;
  costs: number;
  costsByCategory: Record<string, number>;
  revenueByCategory: Record<string, number>;
  mirroredCosts: number;
  seed: number;
  overhead: number;
  liabilities: number; // escrow still held for open runs
  margin: number; // revenue - costs - overhead (network fees added by caller)
  outsidePayers: string[];
  insidePayers: string[];
  payees: string[];
  rejectionsAbsorbed: number;
  acceptedReports: number;
  rejectedReports: number;
}

/** Derive the books from the local ledger. Network fees are reconciled separately from Mirror Node. */
export function computeBooks(db: DbShape): Books {
  const b: Books = {
    escrowIn: 0,
    revenue: 0,
    refunds: 0,
    costs: 0,
    costsByCategory: {},
    revenueByCategory: {},
    mirroredCosts: 0,
    seed: 0,
    overhead: 0,
    liabilities: 0,
    margin: 0,
    outsidePayers: [],
    insidePayers: [],
    payees: [],
    rejectionsAbsorbed: 0,
    acceptedReports: 0,
    rejectedReports: 0,
  };
  const team = new Set(env().TEAM_ACCOUNTS);
  const outside = new Set<string>();
  const inside = new Set<string>();
  const payees = new Set<string>();
  for (const l of db.ledger) {
    switch (l.kind) {
      case "seed":
        b.seed += l.amount;
        break;
      case "escrow_in":
        b.escrowIn += l.amount;
        if (l.counterparty) (team.has(l.counterparty) ? inside : outside).add(l.counterparty);
        break;
      case "revenue":
        b.revenue += l.amount;
        b.revenueByCategory[l.category] = (b.revenueByCategory[l.category] ?? 0) + l.amount;
        break;
      case "refund":
        b.refunds += l.amount;
        break;
      case "cost":
        b.costs += l.amount;
        b.costsByCategory[l.category] = (b.costsByCategory[l.category] ?? 0) + l.amount;
        if (l.mirrored) b.mirroredCosts += l.amount;
        if (l.counterparty && (l.category === "tester_payout" || l.category === "reviewer_payout")) payees.add(l.counterparty);
        break;
      case "overhead":
        b.overhead += l.amount;
        break;
    }
  }
  b.liabilities = b.escrowIn - b.revenue - b.refunds;
  b.margin = b.revenue - b.costs - b.overhead;
  b.outsidePayers = [...outside];
  b.insidePayers = [...inside];
  b.payees = [...payees];
  for (const r of db.reports) {
    if (r.status === "accepted") b.acceptedReports++;
    if (r.status === "rejected") b.rejectedReports++;
  }
  b.rejectionsAbsorbed = db.ledger
    .filter((l) => l.kind === "cost" && l.mirrored && db.reports.some((r) => r.status === "rejected" && l.note.includes(r.id)))
    .reduce((a, l) => a + l.amount, 0);
  return b;
}
