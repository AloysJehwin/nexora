"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface SelectOption {
  value: string;
  label: string;
  /** One short line under the label, shown only in the open list. */
  hint?: string;
}

/**
 * Nexora's dropdown: a select-only combobox (WAI-ARIA pattern). Focus stays on the trigger;
 * arrow keys, Home/End, type-ahead, Enter/Space, Escape and Tab work as they do on a native select.
 * The value is submitted through a hidden input, so it drops into server-action forms unchanged.
 */
export function Select({
  id,
  name,
  options,
  value,
  defaultValue,
  onChange,
  disabled = false,
  className = "",
}: {
  id: string;
  name: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? inner;
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === current));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(selectedIndex);
  const [above, setAbove] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const optionId = (i: number) => `${listId}-o${i}`;

  const show = (index: number) => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (r) {
      const below = window.innerHeight - r.bottom;
      setAbove(below < 280 && r.top > below);
    }
    setActive(index);
    setOpen(true);
  };

  const choose = (index: number) => {
    const o = options[index];
    if (!o) return;
    if (value === undefined) setInner(o.value);
    onChange?.(o.value);
    setOpen(false);
  };

  // Close on a press outside the control.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Keep the active option in view while moving through a long list.
  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const typeahead = (key: string, from: number) => {
    const now = Date.now();
    typed.current = { text: now - typed.current.at < 700 ? typed.current.text + key : key, at: now };
    const q = typed.current.text.toLowerCase();
    const order = [...options.keys()].map((k) => (from + 1 + k) % options.length);
    return order.find((i) => options[i].label.toLowerCase().startsWith(q)) ?? -1;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show(selectedIndex);
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        show(e.key === "Home" ? 0 : last);
      } else if (e.key.length === 1 && /\S/.test(e.key)) {
        const hit = typeahead(e.key, selectedIndex);
        if (hit >= 0) show(hit);
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => Math.min(last, a + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        break;
      case "Home":
      case "PageUp":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
      case "PageDown":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Tab":
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const hit = typeahead(e.key, active);
          if (hit >= 0) setActive(hit);
        }
    }
  };

  const selected = options[selectedIndex];
  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <input type="hidden" name={name} value={current} disabled={disabled} />
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show(selectedIndex))}
        onKeyDown={onKeyDown}
        className={`group flex w-full items-center gap-3 rounded-md border bg-card px-3 py-2 text-left text-[15px] outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ink/10 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "border-ink ring-2 ring-ink/10" : "border-line hover:border-faint"
        }`}
      >
        <span className="min-w-0 flex-1 truncate">{selected?.label}</span>
        <Chevron open={open} />
      </button>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-labelledby={id}
        tabIndex={-1}
        hidden={!open}
        className={`select-pop absolute inset-x-0 z-30 max-h-72 overflow-auto overscroll-contain rounded-lg border border-line bg-card p-1 shadow-[0_12px_32px_-12px_rgb(21_21_20/0.28),0_2px_6px_-2px_rgb(21_21_20/0.08)] ${
          above ? "bottom-full mb-1.5 origin-bottom" : "top-full mt-1.5 origin-top"
        }`}
      >
        {options.map((o, i) => {
          const isSelected = i === selectedIndex;
          const isActive = i === active;
          return (
            <li
              key={o.value}
              id={optionId(i)}
              role="option"
              aria-selected={isSelected}
              data-index={i}
              onPointerMove={() => setActive(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                choose(i);
                triggerRef.current?.focus();
              }}
              className={`flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 transition-colors duration-100 ${isActive ? "bg-paper" : ""}`}
            >
              <span className={`mt-[3px] grid h-4 w-4 shrink-0 place-items-center ${isSelected ? "text-accent" : "text-transparent"}`}>
                <Check />
              </span>
              <span className="min-w-0">
                <span className={`block text-[14.5px] leading-snug ${isSelected ? "font-medium" : ""}`}>{o.label}</span>
                {o.hint ? <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{o.hint}</span> : null}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 group-hover:text-ink ${open ? "rotate-180" : ""}`}>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4">
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
