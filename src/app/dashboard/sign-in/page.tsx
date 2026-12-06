import { SignInForm } from "./form";

export const metadata = { title: "Sign in — Nexora" };

export default function SignIn() {
  return (
    <div className="mx-auto max-w-sm pt-6 sm:pt-12">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in to the dashboard</h1>
      <p className="mt-2 text-sm text-muted">Orders, testers, AI passes and money for every run. The operator token can act; the viewer token is read-only.</p>
      <SignInForm />
    </div>
  );
}
