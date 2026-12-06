"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * The landing page's one authored motion: a whole run, start to finish. A brief and an escrow coin
 * travel to the agent, the rules drop onto the Hedera ledger, applicants are screened, reports are
 * graded, accepted testers are paid, and the report and the refund go back to the builder. The
 * escrow meter inside Nexora drains as money moves. Loops while on screen; pausable; reduced motion
 * swaps travel for fades.
 */

type Pt = [number, number];
type Box = { x: number; y: number; w: number; h: number };
type Layout = {
  w: number;
  h: number;
  fs: number;
  builder: Box;
  nexora: Box;
  testers: Pt[];
  r: number;
  label: (i: number) => { x: number; y: number; anchor: "start" | "middle" };
  b2n: [Pt, Pt];
  n2t: (i: number) => [Pt, Pt];
  ledger: { label: Pt; block0: Pt; step: number; text: Pt };
  drip: Pt;
  chip: Pt;
  lines: { title: number; sub: number; status: number; nxMark: number; nxStatus: number; nxEscrow: number; nxMeter: number; nxKept: number };
};

const DESKTOP: Layout = {
  w: 1000,
  h: 330,
  fs: 13,
  builder: { x: 40, y: 100, w: 190, h: 104 },
  nexora: { x: 395, y: 72, w: 230, h: 160 },
  testers: [
    [850, 62],
    [850, 124],
    [850, 186],
    [850, 248],
  ],
  r: 17,
  label: (i) => ({ x: 880, y: [62, 124, 186, 248][i] + 4.5, anchor: "start" }),
  b2n: [
    [236, 152],
    [389, 152],
  ],
  n2t: (i) => [
    [631, 152],
    [827, [62, 124, 186, 248][i]],
  ],
  ledger: { label: [40, 300], block0: [236, 290], step: 26, text: [430, 300] },
  drip: [510, 236],
  chip: [510, 52],
  lines: { title: 30, sub: 50, status: 86, nxMark: 32, nxStatus: 72, nxEscrow: 110, nxMeter: 120, nxKept: 146 },
};

const MOBILE: Layout = {
  w: 360,
  h: 560,
  fs: 12.5,
  builder: { x: 70, y: 14, w: 220, h: 86 },
  nexora: { x: 40, y: 152, w: 280, h: 152 },
  testers: [
    [60, 392],
    [140, 392],
    [220, 392],
    [300, 392],
  ],
  r: 19,
  label: (i) => ({ x: [60, 140, 220, 300][i], y: 432, anchor: "middle" }),
  b2n: [
    [180, 104],
    [180, 148],
  ],
  n2t: (i) => [
    [180, 308],
    [[60, 140, 220, 300][i], 368],
  ],
  ledger: { label: [20, 482], block0: [20, 494], step: 28, text: [20, 530] },
  drip: [300, 304],
  chip: [262, 126],
  lines: { title: 28, sub: 46, status: 72, nxMark: 30, nxStatus: 64, nxEscrow: 100, nxMeter: 110, nxKept: 136 },
};

const STEPS = ["Brief", "Escrow", "Rules", "Screen", "Grade", "Pay", "Deliver"] as const;
const LAST = STEPS.length - 1;
const TRAVEL = 950;
const STEP_MS = 2300;
const HOLD_MS = 3000;

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export function RunFlow({ price, payout, agentId }: { price: number; payout: number; agentId: string }) {
  const [step, setStep] = useState(0);
  const [landed, setLanded] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(true);
  const [loop, setLoop] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const n = (v: number) => Math.round(v * 100) / 100;
  const money = { escrow: n(price * 3), paid: n(payout * 2), revenue: n(price * 2), refund: n(price), kept: n(price * 2 - payout * 2) };

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && document.visibilityState === "visible"), { threshold: 0.2 });
    io.observe(el);
    const onVis = () => setVisible(document.visibilityState === "visible" && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const pace = reduced ? 1.4 : 1;
    const t1 = setTimeout(() => setLanded(true), TRAVEL);
    const t2 = setTimeout(
      () => {
        setLanded(false);
        if (step === LAST) {
          setLoop((l) => l + 1);
          setStep(0);
        } else setStep(step + 1);
      },
      (step === LAST ? STEP_MS + HOLD_MS : STEP_MS) * pace,
    );
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [step, playing, visible, loop, reduced]);

  const jump = (i: number) => {
    setStep(i);
    setLanded(true);
    setPlaying(false);
  };
  const toggle = () => {
    if (playing) setLanded(true);
    setPlaying(!playing);
  };

  const captions = [
    `The builder sends a brief. Claude checks it and Nexora quotes ${money.escrow} ℏ.`,
    "The builder pays into escrow. It is held as a liability, not revenue.",
    "The rules are locked on Hedera before anyone is recruited.",
    "Applicants are screened on the Mirror Node. A brand-new wallet is turned away.",
    "Testers report. Claude grades each one; the committed rules decide.",
    `Accepted testers are paid ${payout} ℏ each, within a minute.`,
    `The report is stored on Hedera and ${money.refund} ℏ of unused escrow goes back.`,
  ];

  const frame = { step, landed, loop, money, agentId, payout };
  return (
    <div ref={rootRef}>
      <div className="overflow-hidden rounded-xl border border-line bg-card">
        <Stage layout={DESKTOP} className="hidden md:block" {...frame} />
        <Stage layout={MOBILE} className="md:hidden" {...frame} />
      </div>
      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="min-h-[2.75rem] max-w-xl text-[15px] leading-snug md:min-h-0" aria-hidden>
          <span key={`${loop}-${step}`} className="nx-fadein inline-block">
            {captions[step]}
          </span>
        </p>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause the animation" : "Play the animation"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
              {playing ? <path d="M5.5 3.5v9M10.5 3.5v9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" /> : <path d="M5 3.2v9.6L12.5 8z" fill="currentColor" />}
            </svg>
          </button>
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => jump(i)}
              aria-current={i === step ? "step" : undefined}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[12.5px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                i === step ? "bg-ink text-paper" : i < step ? "text-ink hover:bg-paper" : "text-faint hover:bg-paper hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <ol className="sr-only">
        {captions.map((c, i) => (
          <li key={i}>
            {STEPS[i]}: {c}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Stage({
  layout: L,
  className,
  step,
  landed,
  loop,
  money,
  agentId,
  payout,
}: {
  layout: Layout;
  className: string;
  step: number;
  landed: boolean;
  loop: number;
  money: { escrow: number; paid: number; revenue: number; refund: number; kept: number };
  agentId: string;
  payout: number;
}) {
  const done = (k: number) => step > k || (step === k && landed);
  const B = L.builder;
  const X = L.nexora;
  const pad = 16;

  const builderStatus = !done(0) ? "sends the brief" : !done(1) ? `quote: ${money.escrow} ℏ` : !done(6) ? `${money.escrow} ℏ in escrow` : `report in · ${money.refund} ℏ back`;
  const nxStatus = [
    ["reviewing the brief…", `quote ${money.escrow} ℏ`],
    ["waiting for escrow…", `escrow ${money.escrow} ℏ held`],
    ["hashing the rules…", "rules locked on HCS"],
    ["screening 4 applicants…", "3 in · 1 turned away"],
    ["grading 3 reports…", "2 accepted · 1 rejected"],
    ["paying 2 testers…", `paid ${money.paid} ℏ`],
    ["storing the report…", "delivered · refunded"],
  ][step][landed ? 1 : 0];
  const remaining = !done(1) ? 0 : !done(5) ? money.escrow : !done(6) ? money.refund : 0;
  const meter = money.escrow ? remaining / money.escrow : 0;
  const chip = step === 0 || step === 4 ? { text: "Claude", tone: "var(--color-claude)" } : step === 3 ? { text: "Mirror Node", tone: "var(--color-hedera)" } : step === 2 ? { text: "HCS", tone: "var(--color-hedera)" } : step === 6 ? { text: "HFS", tone: "var(--color-hedera)" } : null;

  const ledgerText = [
    `#1 intake approved · ${money.escrow} ℏ`,
    `#2 escrow ${money.escrow} ℏ held`,
    "#3 rules committed",
    "#4 screening · 1 turned away",
    "#5 3 graded · 1 rejected",
    `#6 paid 2 testers`,
    "#7 report, refund and P&L",
  ];
  const written = STEPS.map((_, k) => done(k));
  const latest = written.lastIndexOf(true);
  const block = (k: number): Pt => [L.ledger.block0[0] + k * L.ledger.step, L.ledger.block0[1]];

  // Tester states after screening (step 3) and grading (step 4).
  const tester = (i: number) => {
    if (!done(3)) return { ring: "var(--color-line)", dash: "3 3", mark: null as null | "ok" | "no", text: "", tone: "" };
    if (i === 3) return { ring: "var(--color-bad)", dash: "", mark: "no" as const, text: "new wallet", tone: "var(--color-bad)" };
    if (!done(4)) return { ring: "var(--color-accent)", dash: "", mark: null, text: "testing", tone: "var(--color-muted)" };
    if (i === 2) return { ring: "var(--color-bad)", dash: "", mark: "no" as const, text: "copied report", tone: "var(--color-bad)" };
    return { ring: "var(--color-accent)", dash: "", mark: "ok" as const, text: done(5) ? `+${payout} ℏ` : "accepted", tone: "var(--color-accent)" };
  };

  type Tok = { id: string; from: Pt; to: Pt; delay: number; kind: "doc" | "coin" | "pay" | "refund" | "report" | "probe" | "drip" };
  const tokens: Tok[] = [];
  if (!landed) {
    const rev = (p: [Pt, Pt]): [Pt, Pt] => [p[1], p[0]];
    if (step === 0) tokens.push({ id: "brief", from: L.b2n[0], to: L.b2n[1], delay: 0, kind: "doc" });
    if (step === 1) tokens.push({ id: "coin", from: L.b2n[0], to: L.b2n[1], delay: 0, kind: "coin" });
    if (step === 3) [0, 1, 2, 3].forEach((i) => tokens.push({ id: `probe${i}`, from: L.n2t(i)[0], to: L.n2t(i)[1], delay: i * 70, kind: "probe" }));
    if (step === 4) [0, 1, 2].forEach((i) => tokens.push({ id: `rep${i}`, from: rev(L.n2t(i))[0], to: rev(L.n2t(i))[1], delay: i * 90, kind: "report" }));
    if (step === 5) [0, 1].forEach((i) => tokens.push({ id: `pay${i}`, from: L.n2t(i)[0], to: L.n2t(i)[1], delay: i * 110, kind: "pay" }));
    if (step === 6) {
      tokens.push({ id: "file", from: rev(L.b2n)[0], to: rev(L.b2n)[1], delay: 0, kind: "doc" });
      tokens.push({ id: "refund", from: rev(L.b2n)[0], to: rev(L.b2n)[1], delay: 260, kind: "refund" });
    }
    const [bx, by] = block(step);
    tokens.push({ id: "drip", from: L.drip, to: [bx + 10, by + 6], delay: 420, kind: "drip" });
  }

  return (
    <svg viewBox={`0 0 ${L.w} ${L.h}`} className={`block h-auto w-full ${className}`} role="img" aria-label="A Nexora run, animated: brief, escrow, rules on Hedera, screening, grading, payouts, delivery and refund.">
      {/* links */}
      <line x1={L.b2n[0][0]} y1={L.b2n[0][1]} x2={L.b2n[1][0]} y2={L.b2n[1][1]} stroke="var(--color-line)" strokeWidth={1.5} strokeDasharray="4 5" className={step <= 1 || step === 6 ? "nx-flow" : ""} />
      {L.testers.map((_, i) => {
        const [a, b] = L.n2t(i);
        return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="var(--color-line)" strokeWidth={1.25} strokeDasharray="4 5" opacity={step >= 3 ? 1 : 0.5} className={step >= 3 && step <= 5 ? "nx-flow" : ""} />;
      })}

      {/* builder */}
      <rect x={B.x} y={B.y} width={B.w} height={B.h} rx={12} fill="var(--color-paper)" stroke="var(--color-line)" />
      <text x={B.x + pad} y={B.y + L.lines.title} fontSize={L.fs + 2} fontWeight={600} fill="var(--color-ink)">
        Builder
      </text>
      <text x={B.x + pad} y={B.y + L.lines.sub} fontSize={L.fs - 1} fill="var(--color-muted)">
        orders 3 testers
      </text>
      <text key={builderStatus} x={B.x + pad} y={B.y + L.lines.status} fontSize={L.fs} className="num nx-fadein" fill={done(6) ? "var(--color-accent)" : "var(--color-ink)"}>
        {builderStatus}
      </text>

      {/* activity chip */}
      {chip ? (
        <g key={`${chip.text}-${loop}-${step}`} className="nx-fadein" transform={`translate(${L.chip[0]} ${L.chip[1]})`}>
          <rect x={-(chip.text.length * L.fs * 0.32 + 18)} y={-12} width={chip.text.length * L.fs * 0.64 + 36} height={24} rx={12} fill="var(--color-card)" stroke={chip.tone} strokeOpacity={0.45} />
          <circle cx={-(chip.text.length * L.fs * 0.32 + 6)} cy={0} r={3.5} fill={chip.tone} className={landed ? "" : "nx-blink"} />
          <text x={6} y={4.5} fontSize={L.fs - 1} textAnchor="middle" fill={chip.tone} fontWeight={500}>
            {chip.text}
          </text>
        </g>
      ) : null}

      {/* nexora */}
      <rect x={X.x} y={X.y} width={X.w} height={X.h} rx={14} fill="var(--color-ink)" />
      <text x={X.x + 18} y={X.y + L.lines.nxMark} fontSize={L.fs + 4} fontWeight={600} fill="var(--color-paper)">
        nexora
      </text>
      <text x={X.x + X.w - 18} y={X.y + L.lines.nxMark} fontSize={L.fs - 2} textAnchor="end" className="num" fill="var(--color-paper)" fillOpacity={0.55}>
        {agentId}
      </text>
      <circle cx={X.x + 22} cy={X.y + L.lines.nxStatus - 4} r={3.5} fill={landed ? "var(--color-accent-soft)" : "var(--color-held-soft)"} className={landed ? "" : "nx-blink"} />
      <text key={nxStatus} x={X.x + 34} y={X.y + L.lines.nxStatus} fontSize={L.fs} className="num nx-fadein" fill="var(--color-paper)">
        {nxStatus}
      </text>
      <text x={X.x + 18} y={X.y + L.lines.nxEscrow} fontSize={L.fs - 2} fill="var(--color-paper)" fillOpacity={0.6}>
        escrow held
      </text>
      <text x={X.x + X.w - 18} y={X.y + L.lines.nxEscrow} fontSize={L.fs - 1} textAnchor="end" className="num" fill="var(--color-paper)">
        {remaining} ℏ
      </text>
      <rect x={X.x + 18} y={X.y + L.lines.nxMeter} width={X.w - 36} height={6} rx={3} fill="var(--color-paper)" fillOpacity={0.14} />
      <rect
        x={X.x + 18}
        y={X.y + L.lines.nxMeter}
        width={X.w - 36}
        height={6}
        rx={3}
        fill="var(--color-accent-soft)"
        style={{ transform: `scaleX(${meter})`, transformBox: "fill-box", transformOrigin: "left center", transition: "transform 700ms cubic-bezier(0.16, 1, 0.3, 1)" }}
      />
      <text x={X.x + 18} y={X.y + L.lines.nxKept} fontSize={L.fs - 1} className="num" fill="var(--color-accent-soft)" style={{ opacity: done(5) ? 1 : 0, transition: "opacity 400ms ease-out" }}>
        margin {money.kept} ℏ on {money.revenue} ℏ earned
      </text>

      {/* testers */}
      {L.testers.map(([cx, cy], i) => {
        const t = tester(i);
        const lb = L.label(i);
        return (
          <g key={i} style={{ opacity: step >= 3 ? 1 : 0.35, transition: "opacity 500ms ease-out" }}>
            <circle cx={cx} cy={cy} r={L.r} fill="var(--color-paper)" stroke={t.ring} strokeWidth={1.75} strokeDasharray={t.dash} style={{ transition: "stroke 300ms ease-out" }} />
            <circle cx={cx} cy={cy - 4} r={4.5} fill="var(--color-faint)" />
            <path d={`M${cx - 8} ${cy + 9} a8 7 0 0 1 16 0`} fill="var(--color-faint)" />
            {t.mark ? (
              <g transform={`translate(${cx + L.r * 0.72} ${cy - L.r * 0.72})`}>
                <g key={`${t.mark}-${loop}`} className="nx-pop">
                  <circle r={7.5} fill={t.mark === "ok" ? "var(--color-accent)" : "var(--color-bad)"} />
                  <path d={t.mark === "ok" ? "M-3.2 0.2l2.1 2.1 4.1-4.4" : "M-2.6 -2.6l5.2 5.2M2.6 -2.6l-5.2 5.2"} stroke="var(--color-card)" strokeWidth={1.75} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            ) : null}
            {t.text ? (
              <text key={t.text} x={lb.x} y={lb.y} textAnchor={lb.anchor} fontSize={L.fs - 1} className="nx-fadein num" fill={t.tone}>
                {t.text}
              </text>
            ) : null}
          </g>
        );
      })}

      {/* ledger */}
      <text x={L.ledger.label[0]} y={L.ledger.label[1]} fontSize={L.fs - 1.5} fill="var(--color-muted)">
        Hedera Consensus Service
      </text>
      {STEPS.map((_, k) => {
        const [bx, by] = block(k);
        return <rect key={`${k}-${written[k]}-${loop}`} x={bx} y={by} width={20} height={12} rx={3} fill={written[k] ? "var(--color-hedera)" : "none"} stroke={written[k] ? "none" : "var(--color-line)"} className={written[k] ? "nx-pop" : ""} />;
      })}
      {latest >= 0 ? (
        <text key={`${latest}-${loop}`} x={L.ledger.text[0]} y={L.ledger.text[1]} fontSize={L.fs - 1} className="num nx-fadein" fill="var(--color-hedera)">
          {ledgerText[latest]}
        </text>
      ) : null}

      {/* travelling tokens: remount each step so the journey replays */}
      {tokens.map((t) => (
        <g
          key={`${loop}-${step}-${t.id}`}
          className="nx-token"
          style={
            {
              "--fx": `${t.from[0]}px`,
              "--fy": `${t.from[1]}px`,
              "--tx": `${t.to[0]}px`,
              "--ty": `${t.to[1]}px`,
              "--delay": `${t.delay}ms`,
              "--dur": t.kind === "drip" ? "520ms" : "860ms",
            } as React.CSSProperties
          }
        >
          <Token kind={t.kind} />
        </g>
      ))}
    </svg>
  );
}

function Token({ kind }: { kind: "doc" | "coin" | "pay" | "refund" | "report" | "probe" | "drip" }) {
  if (kind === "drip") return <circle r={4} fill="var(--color-hedera)" />;
  if (kind === "probe") return <circle r={4} fill="var(--color-hedera)" fillOpacity={0.8} />;
  if (kind === "doc" || kind === "report") {
    const fill = kind === "doc" ? "var(--color-card)" : "var(--color-paper)";
    return (
      <g>
        <rect x={-9} y={-11} width={18} height={22} rx={2.5} fill={fill} stroke="var(--color-ink)" strokeWidth={1.25} />
        <path d="M-5 -5h10M-5 -1h10M-5 3h6" stroke="var(--color-muted)" strokeWidth={1.1} strokeLinecap="round" />
      </g>
    );
  }
  const filled = kind === "pay";
  const stroke = kind === "coin" ? "var(--color-ink)" : "var(--color-accent)";
  return (
    <g>
      <circle r={11} fill={filled ? "var(--color-accent)" : "var(--color-card)"} stroke={stroke} strokeWidth={1.5} />
      <text y={4.5} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={filled ? "var(--color-card)" : stroke}>
        ℏ
      </text>
    </g>
  );
}
