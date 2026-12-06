"use server";

import { after } from "next/server";
import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { env } from "@/lib/config";
import { applyToRun, approveHeldPayout, closeRun, createRun, processReport, submitReport, tick } from "@/lib/agent/runs";
import { clientFrom } from "@/lib/agent/intake-limit";
import { builderCookie, recordVerdict } from "@/lib/agent/verdict";
import { endSession, roleForToken, startSession } from "@/lib/session";
import type { Application, Report } from "@/lib/types";

export type FormState<T = unknown> = { ok: boolean; error?: string; data?: T };

function message(err: unknown): string {
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    return `${issue.path.join(".") || "input"}: ${issue.message}`;
  }
  return (err as Error).message ?? "Something went wrong.";
}

const list = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

/** Builders: create a quoted run. Public action; it only creates a quote, no money moves. */
export async function createRunAction(_prev: FormState, form: FormData): Promise<FormState> {
  let id: string;
  try {
    const run = await createRun({
      productName: form.get("productName"),
      productUrl: form.get("productUrl"),
      description: form.get("description"),
      targetKind: form.get("targetKind"),
      targetId: String(form.get("targetId") ?? "").trim() || undefined,
      tasks: list(form.get("tasks")),
      questions: list(form.get("questions")),
      testers: form.get("testers"),
      securityReview: form.get("securityReview") === "on",
      aiTesters: form.get("aiTesters") ?? 0,
      closesOn: String(form.get("closesOn") ?? "").trim() || undefined,
    }, { client: clientFrom(await headers()) });
    id = run.id;
    // Only this browser may later answer "was it worth it?" for the order.
    (await cookies()).set(builderCookie(run.id), run.builderKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 24 * 3600,
      path: `/runs/${run.id}`,
    });
  } catch (err) {
    return { ok: false, error: message(err) };
  }
  redirect(`/runs/${id}`);
}

/** Builders: answer "was it worth it?" once the report is delivered. Only the ordering browser can. */
export async function verdictAction(_prev: FormState, form: FormData): Promise<FormState> {
  const runId = String(form.get("runId") ?? "");
  try {
    await recordVerdict({
      runId,
      key: (await cookies()).get(builderCookie(runId))?.value ?? "",
      rating: form.get("rating"),
      wouldPay: form.get("wouldPay"),
      note: String(form.get("note") ?? "").trim() || undefined,
    });
  } catch (err) {
    return { ok: false, error: message(err) };
  }
  refresh();
  return { ok: true };
}

/** Testers: apply with a Hedera account. Screening runs against the Mirror Node. */
export async function applyAction(_prev: FormState<Application>, form: FormData): Promise<FormState<Application>> {
  try {
    const app = await applyToRun({
      runId: form.get("runId"),
      account: form.get("account"),
      role: form.get("role") ?? "tester",
      payoutRail: form.get("payoutRail") ?? "hedera",
      evmAddress: String(form.get("evmAddress") ?? "").trim() || undefined,
    });
    return { ok: true, data: app };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

/** Testers: submit a report. Grading and payout run right after the response is sent. */
export async function submitReportAction(_prev: FormState<Report>, form: FormData): Promise<FormState<Report>> {
  try {
    const questions = form.getAll("question").map(String);
    const answers = form.getAll("answer").map(String);
    const report = await submitReport({
      runId: form.get("runId"),
      account: form.get("account"),
      interactionTxId: String(form.get("interactionTxId") ?? "").trim() || undefined,
      answers: questions.map((q, i) => ({ question: q, answer: answers[i] ?? "" })),
      findings: form.get("findings"),
    });
    after(async () => {
      await processReport(report.id);
    });
    return { ok: true, data: report };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

/* ---------------- Operator actions (require ADMIN_TOKEN) ---------------- */

function requireAdmin(form: FormData) {
  const token = env().ADMIN_TOKEN;
  if (!token || form.get("token") !== token) throw new Error("Not authorized.");
}

export async function adminAction(_prev: FormState, form: FormData): Promise<FormState> {
  try {
    requireAdmin(form);
    const op = String(form.get("op"));
    if (op === "tick") await tick();
    else if (op === "approve") {
      const tx = await approveHeldPayout(String(form.get("reportId")));
      if (!tx) throw new Error("Nothing to approve (already paid, not escalated, or escrow exhausted).");
    } else if (op === "close") await closeRun(String(form.get("runId")), "operator_closed");
    else throw new Error("Unknown operation.");
    refresh();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

/* ---------------- Dashboard sign-in ---------------- */

export async function signInAction(_prev: FormState, form: FormData): Promise<FormState> {
  const role = roleForToken(String(form.get("token") ?? "").trim());
  if (!role) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return { ok: false, error: "That token is not valid. Use the operator or viewer token from the server's environment." };
  }
  await startSession(role);
  redirect("/dashboard");
}

export async function signOutAction(): Promise<void> {
  await endSession();
  redirect("/dashboard/sign-in");
}
