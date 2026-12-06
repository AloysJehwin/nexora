/**
 * Read and update .env.local in place, keeping comments and order. Values are never printed here.
 */
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const ENV_LOCAL = path.join(process.cwd(), ".env.local");
const EXAMPLE = path.join(process.cwd(), ".env.example");

// Template placeholders that mean "not set".
const PLACEHOLDERS = new Set(["0.0.xxxxxx", "change-me"]);

function valueOf(line: string): string {
  const raw = line.slice(line.indexOf("=") + 1);
  return raw.replace(/\s+#.*$/, "").trim().replace(/^["']|["']$/g, "");
}

function lines(): string[] {
  if (existsSync(ENV_LOCAL)) return readFileSync(ENV_LOCAL, "utf8").split("\n");
  return readFileSync(EXAMPLE, "utf8").split("\n");
}

/** Current values from .env.local (or the template when it does not exist yet). Placeholders read as empty. */
export function readEnvLocal(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of lines()) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=/);
    if (!m) continue;
    const v = valueOf(l);
    out[m[1]] = PLACEHOLDERS.has(v) ? "" : v;
  }
  return out;
}

/** Set keys in .env.local (created from .env.example if missing), file mode 600. */
export function upsertEnvLocal(updates: Record<string, string>): void {
  const out = lines();
  const pending = new Map(Object.entries(updates));
  for (let i = 0; i < out.length; i++) {
    const m = out[i].match(/^\s*#?\s*([A-Z0-9_]+)\s*=/);
    if (!m || !pending.has(m[1])) continue;
    out[i] = `${m[1]}=${pending.get(m[1])}`;
    pending.delete(m[1]);
  }
  if (pending.size) {
    if (out[out.length - 1] !== "") out.push("");
    for (const [k, v] of pending) out.push(`${k}=${v}`);
  }
  writeFileSync(ENV_LOCAL, out.join("\n").replace(/\n*$/, "\n"), { mode: 0o600 });
  chmodSync(ENV_LOCAL, 0o600);
}
