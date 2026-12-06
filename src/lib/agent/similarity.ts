/** Cheap duplicate detection: Jaccard similarity over word 3-gram shingles. */

function normalize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function shingles(text: string, n = 3): Set<string> {
  const words = normalize(text);
  const out = new Set<string>();
  if (words.length < n) {
    if (words.length) out.add(words.join(" "));
    return out;
  }
  for (let i = 0; i <= words.length - n; i++) out.add(words.slice(i, i + n).join(" "));
  return out;
}

export function similarity(a: string, b: string): number {
  const sa = shingles(a);
  const sb = shingles(b);
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  for (const s of sa) if (sb.has(s)) inter++;
  return inter / (sa.size + sb.size - inter);
}

export function maxSimilarity(text: string, others: { id: string; text: string }[]): { maxScore: number; withReportId?: string } {
  let best = { maxScore: 0, withReportId: undefined as string | undefined };
  for (const o of others) {
    const s = similarity(text, o.text);
    if (s > best.maxScore) best = { maxScore: s, withReportId: o.id };
  }
  return best;
}
