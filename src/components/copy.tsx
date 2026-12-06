"use client";

import { useState } from "react";

export function Copy({ value, className = "" }: { value: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      className={`rounded border border-line px-2 py-0.5 text-xs text-muted hover:border-ink hover:text-ink ${className}`}
    >
      {done ? "copied" : "copy"}
    </button>
  );
}
