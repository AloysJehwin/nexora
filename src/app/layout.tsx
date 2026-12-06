import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { AgentPulse } from "@/components/agent-pulse";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Nexora — paid user testing, run by an agent",
  description:
    "Nexora recruits real testers for your app, verifies their usage on Hedera, grades their reports and pays only for accepted work. Its books are public on HCS.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line bg-paper/90 backdrop-blur sticky top-0 z-10">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-3">
            <Link href="/" className="flex items-baseline gap-1.5 text-[19px] font-semibold tracking-tight">
              nexora
            </Link>
            <nav className="flex items-center gap-5 text-sm text-muted">
              <Link href="/board" className="hover:text-ink">Board</Link>
              <Link href="/runs/new" className="hover:text-ink">Order a run</Link>
              <Link href="/books" className="hover:text-ink">Books</Link>
              <Link href="/guardrails" className="hover:text-ink">Guardrails</Link>
            </nav>
            <div className="ml-auto">
              <Suspense fallback={<span className="text-xs text-faint">agent…</span>}>
                <AgentPulse />
              </Suspense>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-6xl px-5 py-6 text-xs text-muted">
            Nexora is an autonomous agent with its own Hedera account. It earns from builders, pays testers and its own costs, and
            publishes every decision and ledger line to HCS.
          </div>
        </footer>
      </body>
    </html>
  );
}
