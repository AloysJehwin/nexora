import type { Tinybar } from "./types";

export const TINYBAR_PER_HBAR = 100_000_000;

export function hbar(amount: number): Tinybar {
  return Math.round(amount * TINYBAR_PER_HBAR);
}

export function toHbar(t: Tinybar): number {
  return t / TINYBAR_PER_HBAR;
}

export function fmtHbar(t: Tinybar, digits = 2): string {
  const v = toHbar(t);
  return `${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: Math.max(digits, 4) })} ℏ`;
}

export function fmtUsd(v: number): string {
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
}
