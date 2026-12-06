"use client";

import { useEffect, useId, useRef, useState } from "react";

/* Dates are plain "YYYY-MM-DD" strings in UTC: the agent closes runs on UTC time, and string dates
   render the same on the server and in the browser, so there is no hydration mismatch. */

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const toMs = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => fromMs(toMs(d) + n * 86_400_000);
export const daysBetween = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / 86_400_000);
const weekday = (d: string) => (new Date(toMs(d)).getUTCDay() + 6) % 7; // Monday = 0
const monthKey = (d: string) => d.slice(0, 7);
const shiftMonth = (key: string, n: number) => {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7)) - 1 + n;
  return fromMs(Date.UTC(y, m, 1)).slice(0, 7);
};
const clamp = (d: string, lo: string, hi: string) => (d < lo ? lo : d > hi ? hi : d);

export function formatDay(d: string) {
  const date = new Date(toMs(d));
  return `${DAYS[weekday(d)].slice(0, 3)} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCFullYear()}`;
}

function monthGrid(key: string): (string | null)[] {
  const first = `${key}-01`;
  const lead = weekday(first);
  const len = daysBetween(first, `${shiftMonth(key, 1)}-01`);
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let i = 0; i < len; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  return cells;
}

/**
 * Nexora's calendar: picks the day a run stops taking testers. Days from `today` up to the chosen day
 * are shaded as the testing window. Keyboard: arrows move by day and week, PageUp/PageDown by month,
 * Home/End to the week's edges, Enter or Space picks, Escape closes.
 */
export function DatePicker({
  id,
  name,
  today,
  min,
  max,
  defaultValue,
  presets = [],
}: {
  id: string;
  name: string;
  today: string;
  min: string;
  max: string;
  defaultValue: string;
  presets?: { label: string; days: number }[];
}) {
  const [value, setValue] = useState(clamp(defaultValue, min, max));
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(value);
  const [view, setView] = useState(monthKey(value));
  const [above, setAbove] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const dialogId = useId();
  const headingId = `${dialogId}-h`;

  const show = () => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (r) {
      const below = window.innerHeight - r.bottom;
      setAbove(below < 420 && r.top > below);
    }
    setFocus(value);
    setView(monthKey(value));
    moved.current = true;
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };
  const pick = (d: string) => {
    setValue(d);
    close();
  };
  const moveFocus = (d: string) => {
    const next = clamp(d, min, max);
    setFocus(next);
    setView(monthKey(next));
    moved.current = true;
  };

  // Put keyboard focus on the focused day after it moves (opening, arrows, month change).
  useEffect(() => {
    if (!open || !moved.current) return;
    moved.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus();
  }, [open, focus, view]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onGridKey = (e: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in steps) {
      e.preventDefault();
      moveFocus(addDays(focus, steps[e.key]));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      const key = shiftMonth(monthKey(focus), e.key === "PageUp" ? -1 : 1);
      const day = Math.min(Number(focus.slice(8, 10)), daysBetween(`${key}-01`, `${shiftMonth(key, 1)}-01`));
      moveFocus(`${key}-${String(day).padStart(2, "0")}`);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      moveFocus(addDays(focus, e.key === "Home" ? -weekday(focus) : 6 - weekday(focus)));
    }
  };

  const length = daysBetween(today, value);
  const cells = monthGrid(view);
  const canPrev = view > monthKey(min);
  const canNext = view < monthKey(max);
  // The one day in the grid reachable with Tab: the focused day, or the first open day of the month on show.
  const tabDay = monthKey(focus) === view ? focus : (cells.find((d) => d && d >= min && d <= max) ?? null);

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          close();
        }
      }}
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <input type="hidden" name={name} value={value} />
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            show();
          }
        }}
        className={`group flex w-full items-center gap-3 rounded-md border bg-card px-3 py-2 text-left text-[15px] outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10 ${
          open ? "border-ink ring-2 ring-ink/10" : "border-line hover:border-faint"
        }`}
      >
        <CalendarIcon />
        <span className="min-w-0 flex-1 truncate">{formatDay(value)}</span>
        <span className="num shrink-0 text-[13px] text-muted">{length} {length === 1 ? "day" : "days"}</span>
      </button>

      <div
        id={dialogId}
        role="dialog"
        aria-modal="false"
        aria-labelledby={headingId}
        hidden={!open}
        className={`select-pop absolute left-0 z-30 w-[19.5rem] max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-card p-3 shadow-[0_16px_40px_-14px_rgb(21_21_20/0.3),0_2px_6px_-2px_rgb(21_21_20/0.08)] ${
          above ? "bottom-full mb-1.5 origin-bottom-left" : "top-full mt-1.5 origin-top-left"
        }`}
      >
        <div className="flex items-center justify-between px-1 pb-2">
          <div id={headingId} className="text-[15px] font-medium tracking-tight" aria-live="polite">
            {MONTHS[Number(view.slice(5, 7)) - 1]} <span className="text-muted">{view.slice(0, 4)}</span>
          </div>
          <div className="flex gap-1">
            <NavButton label="Previous month" disabled={!canPrev} onClick={() => setView(shiftMonth(view, -1))} dir={-1} />
            <NavButton label="Next month" disabled={!canNext} onClick={() => setView(shiftMonth(view, 1))} dir={1} />
          </div>
        </div>

        <div ref={gridRef} role="grid" aria-labelledby={headingId} onKeyDown={onGridKey}>
          <div role="row" className="grid grid-cols-7">
            {DAYS.map((d) => (
              <div key={d} role="columnheader" aria-label={d} className="pb-1.5 text-center text-[11px] font-medium uppercase tracking-[0.06em] text-faint">
                {d.slice(0, 2)}
              </div>
            ))}
          </div>
          {Array.from({ length: cells.length / 7 }, (_, row) => (
            <div key={row} role="row" className="grid grid-cols-7">
              {cells.slice(row * 7, row * 7 + 7).map((d, col) => {
                if (!d) return <div key={col} role="gridcell" />;
                const out = d < min || d > max;
                const selected = d === value;
                const inWindow = d >= today && d < value;
                const isToday = d === today;
                const startOfBand = inWindow && (d === today || weekday(d) === 0);
                const endOfBand = inWindow && weekday(d) === 6;
                return (
                  <div
                    key={d}
                    role="gridcell"
                    aria-selected={selected}
                    className={`relative py-0.5 ${inWindow ? "bg-accent-soft/70" : ""} ${startOfBand ? "rounded-l-full" : ""} ${endOfBand ? "rounded-r-full" : ""} ${
                      selected && d > today && weekday(d) !== 0 ? "bg-linear-to-r from-accent-soft/70 from-50% to-transparent to-50%" : ""
                    }`}
                  >
                    <button
                      type="button"
                      data-day={d}
                      tabIndex={d === tabDay ? 0 : -1}
                      disabled={out}
                      aria-label={`${formatDay(d)}${isToday ? ", today" : ""}${out ? ", not available" : ""}`}
                      aria-current={isToday ? "date" : undefined}
                      onClick={() => pick(d)}
                      onFocus={() => setFocus(d)}
                      className={`num relative mx-auto grid h-10 w-10 place-items-center rounded-full text-[14px] outline-none transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-ink/40 sm:h-9 sm:w-9 ${
                        selected
                          ? "bg-ink font-medium text-paper"
                          : out
                            ? "cursor-not-allowed text-faint/60"
                            : inWindow
                              ? "text-accent hover:bg-card"
                              : "hover:bg-paper"
                      }`}
                    >
                      {Number(d.slice(8, 10))}
                      {isToday ? <span className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? "bg-paper" : "bg-accent"}`} /> : null}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          {presets.map((p) => {
            const d = clamp(addDays(today, p.days), min, max);
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => pick(d)}
                className={`rounded-full border px-2.5 py-1 text-[12.5px] transition-colors duration-100 ${
                  d === value ? "border-ink bg-ink text-paper" : "border-line text-muted hover:border-ink hover:text-ink"
                }`}
              >
                {p.label}
              </button>
            );
          })}
          <span className="ml-auto text-[12px] text-muted">closes 23:59 UTC</span>
        </div>
      </div>
    </div>
  );
}

function NavButton({ label, disabled, onClick, dir }: { label: string; disabled: boolean; onClick: () => void; dir: -1 | 1 }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-8 w-8 place-items-center rounded-md text-muted outline-none transition-colors hover:bg-paper hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/30 disabled:pointer-events-none disabled:opacity-30"
    >
      <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4">
        <path d={dir < 0 ? "M10 4L6 8l4 4" : "M6 4l4 4-4 4"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4 shrink-0 text-muted group-hover:text-ink">
      <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2.5 6.5h11M5.5 1.75v2.5M10.5 1.75v2.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
