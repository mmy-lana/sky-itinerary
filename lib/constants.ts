import {
  BedDouble,
  Briefcase,
  Landmark,
  Plane,
  TrainFront,
  UtensilsCrossed,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ActivityCategory, CurrencyCode } from "@/types/itinerary";

export interface CategoryMeta {
  label: ActivityCategory;
  icon: LucideIcon;
  badgeClasses: string;
}

export const CATEGORY_META: Record<ActivityCategory, CategoryMeta> = {
  Flight: {
    label: "Flight",
    icon: Plane,
    badgeClasses: "bg-sky-50 text-sky-700 border-sky-200",
  },
  Lodging: {
    label: "Lodging",
    icon: BedDouble,
    badgeClasses: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  Food: {
    label: "Food",
    icon: UtensilsCrossed,
    badgeClasses: "bg-amber-50 text-amber-700 border-amber-200",
  },
  Sightseeing: {
    label: "Sightseeing",
    icon: Landmark,
    badgeClasses: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  Transport: {
    label: "Transport",
    icon: TrainFront,
    badgeClasses: "bg-violet-50 text-violet-700 border-violet-200",
  },
  Meeting: {
    label: "Meeting",
    icon: Briefcase,
    badgeClasses: "bg-slate-50 text-slate-700 border-slate-200",
  },
};

export const CURRENCY_CODES: readonly CurrencyCode[] = [
  "JPY",
  "USD",
  "EUR",
  "GBP",
  "SGD",
  "AUD",
  "CHF",
];

const currencyDisplayNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "currency" })
    : null;

export interface CurrencyOption {
  code: CurrencyCode;
  label: string;
}

export const CURRENCIES: CurrencyOption[] = CURRENCY_CODES.map((code) => ({
  code,
  label: currencyDisplayNames ? currencyDisplayNames.of(code) ?? code : code,
}));

export const STORAGE_KEY = "sky-itinerary-v1";
export const HASH_PREFIX = "plan";
export const MAX_DAYS = 30;
export const TAB_DWELL_DELAY_MS = 500;