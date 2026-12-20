import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function shortenAddress(address?: string | null, chars = 4): string {
  if (!address) return "";
  if (address.length <= chars * 2 + 2) return address;
  return `${address.slice(0, chars + 2)}…${address.slice(-chars)}`;
}

export function shortenHash(hash?: string | null, chars = 6): string {
  if (!hash) return "";
  if (hash.length <= chars * 2 + 2) return hash;
  return `${hash.slice(0, chars + 2)}…${hash.slice(-chars)}`;
}

export function formatQms(wei: bigint | null | undefined, maxDecimals = 6): string {
  if (wei === null || wei === undefined) return "—";
  const isNeg = wei < 0n;
  const abs = isNeg ? -wei : wei;
  const whole = abs / 10n ** 18n;
  const frac = abs % 10n ** 18n;
  if (frac === 0n) return `${isNeg ? "-" : ""}${whole.toLocaleString("en-US")}`;
  const fracStr = frac.toString().padStart(18, "0").slice(0, maxDecimals).replace(/0+$/, "");
  if (!fracStr) return `${isNeg ? "-" : ""}${whole.toLocaleString("en-US")}`;
  return `${isNeg ? "-" : ""}${whole.toLocaleString("en-US")}.${fracStr}`;
}

export function formatGwei(wei: bigint | null | undefined): string {
  if (wei === null || wei === undefined) return "—";
  const whole = wei / 10n ** 9n;
  const frac = (wei % 10n ** 9n).toString().padStart(9, "0").slice(0, 3).replace(/0+$/, "");
  return frac ? `${whole}.${frac} Gwei` : `${whole} Gwei`;
}

export function formatTimestamp(unixSeconds: bigint | number | null | undefined): string {
  if (unixSeconds === null || unixSeconds === undefined) return "Unavailable";
  const ms = Number(unixSeconds) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return "Unavailable";
  return new Date(ms).toLocaleString();
}

export function formatRelativeTime(unixSeconds: bigint | number | null | undefined): string {
  if (unixSeconds === null || unixSeconds === undefined) return "Unavailable";
  const sec = Number(unixSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return "Unavailable";
  const diff = Math.floor(Date.now() / 1000) - sec;
  if (diff < 0) return "just now";
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
