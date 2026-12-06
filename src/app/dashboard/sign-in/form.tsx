"use client";

import { useActionState } from "react";
import { signInAction, type FormState } from "@/app/actions";

export function SignInForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signInAction, { ok: false });
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="token">Access token</label>
        <input id="token" name="token" type="password" required autoComplete="current-password" className="num mt-1.5" aria-describedby={state.error ? "token-error" : undefined} />
      </div>
      {state.error ? (
        <p id="token-error" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-paper hover:bg-ink/85 disabled:opacity-60">
        {pending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
