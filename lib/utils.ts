import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { differenceInMinutes, format, parse } from "date-fns";
import type { Ref, RefCallback } from "react";
import type { CurrencyDefinition } from "@/types/itinerary";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function mergeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") {
        ref(node);
      } else if (ref != null) {
        ref.current = node;
      }
    }
  };
}

export function createId(prefix: string): string {
  const globalCrypto = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (globalCrypto && typeof globalCrypto.randomUUID === "function") {
    return `${prefix}_${globalCrypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function formatMoney(
  amount: number,
  currencyCode: string,
  customCurrencies?: CurrencyDefinition[],
): string {
  const custom = customCurrencies?.find((item) => item.code === currencyCode);
  if (!custom) {
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode }).format(
        amount,
      );
    } catch {
      // Unknown currency codes throw a RangeError from Intl; fall through to the
      // code-prefixed fallback below so the formatter never throws.
    }
  }
  const prefix = custom?.symbol ?? currencyCode;
  return `${prefix} ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTimeLabel(time: string): string {
  const parsed = parse(time, "HH:mm", new Date());
  return format(parsed, "h:mm a");
}

export function formatDayDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatDurationLabel(start: string, end: string): string {
  const startDate = parse(start, "HH:mm", new Date());
  const endDate = parse(end, "HH:mm", new Date());
  const totalMinutes = differenceInMinutes(endDate, startDate);
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function shiftISODate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  const shiftedYear = date.getFullYear();
  const shiftedMonth = String(date.getMonth() + 1).padStart(2, "0");
  const shiftedDay = String(date.getDate()).padStart(2, "0");
  return `${shiftedYear}-${shiftedMonth}-${shiftedDay}`;
}