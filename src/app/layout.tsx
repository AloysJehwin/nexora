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

function NavLinks() {
  const links: [string, string][] = [
    ["/board", "Board"],
    ["/runs/new", "Order a run"],
    ["/business", "Business"],
    ["/books", "Books"],
    ["/guardrails", "Guardrails"],
    ["/dashboard", "Dashboard"],
  ];
  return links.map(([href, label]) => (
    <Link key={href} href={href} className="shrink-0 whitespace-nowrap hover:text-ink">
      {label}
    </Link>
  ));
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-5">
            <Link href="/" className="flex items-baseline gap-1.5 text-[19px] font-semibold tracking-tight">
              nexora
            </Link>
            <nav className="hidden items-center gap-5 text-sm text-muted md:flex">
              <NavLinks />
            </nav>
            <div className="ml-auto min-w-0">
              <Suspense fallback={<span className="text-xs text-faint">agent…</span>}>
                <AgentPulse />
              </Suspense>
            </div>
          </div>
          <nav className="flex gap-5 overflow-x-auto border-t border-line/70 px-4 py-2 text-sm text-muted md:hidden" aria-label="Main">
            <NavLinks />
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-5 sm:py-10">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-muted sm:px-5">
            Nexora is an autonomous agent with its own Hedera account. It earns from builders, pays testers and its own costs, and
            publishes every decision and ledger line to HCS.
          </div>
        </footer>
      </body>
    </html>
  );
}
