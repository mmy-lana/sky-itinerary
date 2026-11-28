import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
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
  // Pure wall-clock conversion: building a Date and formatting it is not safe
  // for every HH:mm value (times skipped by a DST spring-forward shift render
  // as a different clock time), and the label must match the typed input.
  const [hour, minute] = time.split(":").map(Number);
  const period = hour < 12 ? "AM" : "PM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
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
  // Wall-clock minute arithmetic (no Date involved): durations must not depend
  // on the host timezone or on DST shifts of the reference day.
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  let totalMinutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  if (totalMinutes < 0) {
    // An end time before the start time is an overnight range (a red-eye that
    // lands "before" it takes off in wall-clock time): it wraps past midnight.
    totalMinutes += 24 * 60;
  }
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