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
    badgeClasses: "bg-jade-50 text-jade-700 border-jade-200",
  },
  Lodging: {
    label: "Lodging",
    icon: BedDouble,
    badgeClasses: "bg-plum-50 text-plum-700 border-plum-200",
  },
  Food: {
    label: "Food",
    icon: UtensilsCrossed,
    badgeClasses: "bg-brass-50 text-brass-700 border-brass-200",
  },
  Sightseeing: {
    label: "Sightseeing",
    icon: Landmark,
    badgeClasses: "bg-pine-50 text-pine-700 border-pine-200",
  },
  Transport: {
    label: "Transport",
    icon: TrainFront,
    badgeClasses: "bg-steel-50 text-steel-700 border-steel-200",
  },
  Meeting: {
    label: "Meeting",
    icon: Briefcase,
    badgeClasses: "bg-ink-50 text-ink-700 border-ink-200",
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