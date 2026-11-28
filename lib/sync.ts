import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import { z } from "zod";
import { MAX_DAYS } from "@/lib/constants";
import type { ActivityItem, CurrencyDefinition, ItinerarySnapshot } from "@/types/itinerary";

export type SyncResult =
  | { ok: true; data: ItinerarySnapshot }
  | { ok: false; reason: "empty" | "corrupt" | "invalid" };

const CATEGORY_VALUES = [
  "Flight",
  "Lodging",
  "Food",
  "Sightseeing",
  "Transport",
  "Meeting",
] as const;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const categorySchema = z.enum(CATEGORY_VALUES);
const currencySchema = z.string().min(1).max(10);
const timeSchema = z.string().regex(TIME_PATTERN, "Time must match HH:mm");

const activitySchema = z
  .object({
    id: z.string().min(1).max(64),
    title: z.string().min(1).max(120),
    category: categorySchema,
    startTime: timeSchema,
    endTime: timeSchema,
    location: z.string().max(200).optional(),
    notes: z.string().max(500).optional(),
    cost: z.number().min(0).finite().optional(),
    currency: currencySchema,
  })
  .refine((activity) => activity.endTime !== activity.startTime, {
    message: "endTime must differ from startTime (an earlier endTime wraps past midnight)",
    path: ["endTime"],
  });

const daySchema = z.object({
  id: z.string().min(1).max(64),
  dayNumber: z.number().int().min(1).max(MAX_DAYS),
  date: z.string().regex(DATE_PATTERN, "Date must be yyyy-MM-dd"),
  activities: z.array(activitySchema),
});

const customCurrencySchema = z.object({
  code: z.string().min(1).max(10),
  label: z.string().min(1).max(80),
  symbol: z.string().min(0).max(16).optional(),
  isCustom: z.boolean().optional(),
});

const itinerarySchema: z.ZodType<ItinerarySnapshot> = z.object({
  metadata: z.object({
    title: z.string().min(1).max(120),
    destination: z.string().min(1).max(120),
    startDate: z.string().regex(DATE_PATTERN, "Date must be yyyy-MM-dd"),
  }),
  days: z.array(daySchema).min(1).max(MAX_DAYS),
  customCurrencies: z.array(customCurrencySchema).optional(),
});

function compactActivity(activity: ActivityItem): ActivityItem {
  const compacted: ActivityItem = {
    id: activity.id,
    title: activity.title,
    category: activity.category,
    startTime: activity.startTime,
    endTime: activity.endTime,
    currency: activity.currency,
  };
  if (activity.location !== undefined && activity.location.length > 0) {
    compacted.location = activity.location;
  }
  if (activity.notes !== undefined && activity.notes.length > 0) {
    compacted.notes = activity.notes;
  }
  if (activity.cost !== undefined && activity.cost !== null) {
    compacted.cost = activity.cost;
  }
  return compacted;
}

function compactCurrency(currency: CurrencyDefinition): CurrencyDefinition {
  const compacted: CurrencyDefinition = {
    code: currency.code,
    label: currency.label,
  };
  if (currency.symbol !== undefined && currency.symbol.length > 0) {
    compacted.symbol = currency.symbol;
  }
  if (currency.isCustom !== undefined) {
    compacted.isCustom = currency.isCustom;
  }
  return compacted;
}

export function compressItinerary(data: ItinerarySnapshot): string {
  const serialized = JSON.stringify({
    metadata: data.metadata,
    days: data.days.map((day) => ({
      id: day.id,
      dayNumber: day.dayNumber,
      date: day.date,
      activities: day.activities.map(compactActivity),
    })),
    ...(data.customCurrencies && data.customCurrencies.length > 0
      ? { customCurrencies: data.customCurrencies.map(compactCurrency) }
      : {}),
  });
  return compressToEncodedURIComponent(serialized);
}

export function decompressItinerary(payload: string): SyncResult {
  if (!payload || payload.trim().length === 0) {
    return { ok: false, reason: "empty" };
  }

  const decompressed = decompressFromEncodedURIComponent(payload);
  if (decompressed === null || decompressed === "") {
    return { ok: false, reason: "corrupt" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(decompressed);
  } catch {
    return { ok: false, reason: "corrupt" };
  }

  const result = itinerarySchema.safeParse(parsed);
  if (!result.success) {
    return { ok: false, reason: "invalid" };
  }

  return { ok: true, data: result.data };
}

export function generateShareableUrl(data: ItinerarySnapshot): string {
  if (typeof window === "undefined") {
    return "";
  }
  const { origin, pathname } = window.location;
  return `${origin}${pathname}#plan=${compressItinerary(data)}`;
}