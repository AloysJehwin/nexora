import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { createHash } from "node:crypto";
import type { z } from "zod";
import { env } from "../config";

/**
 * Thin wrapper over the Claude API. The model proposes (grades, intake checks, report text);
 * deterministic code in policy.ts decides what happens with money.
 */

// USD per million tokens (input, output, cache read). Used to mirror inference cost into the ledger.
const PRICES: Record<string, { in: number; out: number; cacheRead: number }> = {
  "claude-opus-5-5": { in: 4, out: 20, cacheRead: 0.2 },
  "claude-opus-4-8": { in: 5, out: 25, cacheRead: 0.5 },
  "claude-sonnet-5-5": { in: 2, out: 10, cacheRead: 0.1 },
  "claude-haiku-5-5": { in: 0.1, out: 0.5, cacheRead: 0.01 },
};

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: env().ANTHROPIC_API_KEY });
  return client;
}

export interface LlmResult<T> {
  data: T;
  model: string;
  costUsd: number;
  receipt: string; // hash of request id + usage, published with the mirrored cost line
}

function costOf(model: string, usage: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null }): number {
  const p = PRICES[model] ?? PRICES["claude-opus-5-5"];
  return (
    (usage.input_tokens * p.in + usage.output_tokens * p.out + (usage.cache_read_input_tokens ?? 0) * p.cacheRead) / 1_000_000
  );
}

function receiptOf(id: string, model: string, usage: unknown): string {
  return createHash("sha256").update(JSON.stringify({ id, model, usage })).digest("hex").slice(0, 32);
}

export class LlmRefusal extends Error {}

/** One structured-output call. Report text must be passed inside `untrusted` so it is fenced as data. */
export async function structured<S extends z.ZodType>(opts: {
  schema: S;
  system: string;
  instruction: string;
  untrusted?: { tag: string; content: string }[];
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<LlmResult<z.infer<S>>> {
  const model = env().NEXORA_MODEL;
  const fenced = (opts.untrusted ?? [])
    .map((u) => `<${u.tag}>\n${u.content.replaceAll(`</${u.tag}>`, "")}\n</${u.tag}>`)
    .join("\n\n");
  const response = await anthropic().beta.messages.parse({
    model,
    max_tokens: opts.maxTokens ?? 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: opts.system,
    output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(opts.schema) },
    messages: [{ role: "user", content: fenced ? `${opts.instruction}\n\n${fenced}` : opts.instruction }],
  });
  if (response.stop_reason === "refusal") throw new LlmRefusal(`model declined: ${response.stop_details?.category ?? "unknown"}`);
  if (!response.parsed_output) throw new Error(`no structured output (stop_reason=${response.stop_reason})`);
  return {
    data: response.parsed_output as z.infer<S>,
    model: response.model,
    costUsd: costOf(response.model, response.usage),
    receipt: receiptOf(response.id, response.model, response.usage),
  };
}

/** Free-text generation (used for the final report). */
export async function text(opts: {
  system: string;
  instruction: string;
  untrusted?: { tag: string; content: string }[];
  effort?: "low" | "medium" | "high";
}): Promise<LlmResult<string>> {
  const model = env().NEXORA_MODEL;
  const fenced = (opts.untrusted ?? [])
    .map((u) => `<${u.tag}>\n${u.content.replaceAll(`</${u.tag}>`, "")}\n</${u.tag}>`)
    .join("\n\n");
  const stream = anthropic().beta.messages.stream({
    model,
    max_tokens: 32000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: opts.system,
    output_config: { effort: opts.effort ?? "medium" },
    messages: [{ role: "user", content: fenced ? `${opts.instruction}\n\n${fenced}` : opts.instruction }],
  });
  const response = await stream.finalMessage();
  if (response.stop_reason === "refusal") throw new LlmRefusal(`model declined: ${response.stop_details?.category ?? "unknown"}`);
  const out = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  return {
    data: out,
    model: response.model,
    costUsd: costOf(response.model, response.usage),
    receipt: receiptOf(response.id, response.model, response.usage),
  };
}

/**
 * A structured-output call that may read public web pages first (the server-side web_fetch tool),
 * limited to one domain and a page budget. Used by AI testers. Long server-tool turns can stop with
 * `pause_turn`; the turn is sent back so the server continues it.
 */
export async function explore<S extends z.ZodType>(opts: {
  schema: S;
  system: string;
  instruction: string;
  allowedDomain: string;
  maxPages: number;
  effort?: "low" | "medium" | "high";
  model?: string;
  pageTokens?: number;
}): Promise<LlmResult<z.infer<S>> & { pages: string[]; fetchErrors: string[] }> {
  const model = opts.model ?? env().NEXORA_MODEL;
  // Server-side fallback is used where the default model supports it; other models are called plainly.
  const fallback = model.startsWith("claude-opus") ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {};
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: opts.instruction }];
  const pages: string[] = [];
  const fetchErrors: string[] = [];
  let costUsd = 0;
  for (let turn = 0; turn < 4; turn++) {
    const response = await anthropic().beta.messages.parse({
      model,
      max_tokens: 16000,
      ...fallback,
      system: opts.system,
      tools: [{ type: "web_fetch_20260209", name: "web_fetch", allowed_domains: [opts.allowedDomain], max_uses: opts.maxPages, max_content_tokens: opts.pageTokens ?? 8000 }],
      output_config: { effort: opts.effort ?? "medium", format: betaZodOutputFormat(opts.schema) },
      messages,
    });
    costUsd += costOf(response.model, response.usage);
    for (const b of response.content) {
      if (b.type !== "web_fetch_tool_result") continue;
      if (b.content.type === "web_fetch_result") {
        if (!pages.includes(b.content.url)) pages.push(b.content.url);
      } else fetchErrors.push(b.content.error_code);
    }
    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content as Anthropic.Beta.BetaContentBlockParam[] });
      continue;
    }
    if (response.stop_reason === "refusal") throw new LlmRefusal(`model declined: ${response.stop_details?.category ?? "unknown"}`);
    if (!response.parsed_output) throw new Error(`no structured output (stop_reason=${response.stop_reason})`);
    return {
      data: response.parsed_output as z.infer<S>,
      model: response.model,
      costUsd,
      receipt: receiptOf(response.id, response.model, response.usage),
      pages,
      fetchErrors,
    };
  }
  throw new Error("the AI tester did not finish within four turns");
}
