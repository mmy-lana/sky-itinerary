/**
 * Currency-domain tests for the seeded dual-currency totals (JPY/USD) and the
 * money formatter behind them: per-currency summing, custom-currency handling,
 * and the unknown-code fallback that must never throw.
 */
import assert from "node:assert";
import { describe, it } from "node:test";
import { selectDayTotals, selectTripTotals } from "../features/itinerary/store/useItineraryStore";
import { formatMoney } from "../lib/utils";
import type { ActivityItem, DayPlan } from "../types/itinerary";

function activity(overrides: Partial<ActivityItem>): ActivityItem {
  return {
    id: "act_1",
    title: "Activity",
    category: "Meeting",
    startTime: "09:00",
    endTime: "09:30",
    currency: "JPY",
    ...overrides,
  };
}

function day(dayNumber: number, activities: ActivityItem[]): DayPlan {
  return { id: `day_${dayNumber}`, dayNumber, date: "2026-10-15", activities };
}

describe("selectTripTotals (dual-currency totals)", () => {
  it("sums each currency independently, matching the seeded header totals", () => {
    const days = [
      day(1, [
        activity({ cost: 800000, currency: "JPY" }),
        activity({ cost: 420, currency: "USD" }),
      ]),
      day(2, [activity({ cost: 437300, currency: "JPY" })]),
      day(3, [activity({ cost: 0, currency: "JPY" })]),
    ];
    const totals = selectTripTotals(days);
    assert.equal(totals.JPY, 1237300);
    assert.equal(totals.USD, 420);
  });

  it("ignores activities without a cost and seeds all known currencies at zero", () => {
    const totals = selectTripTotals([day(1, [activity({ cost: undefined, currency: "EUR" })])]);
    assert.equal(totals.EUR, 0);
    assert.equal(totals.JPY, 0);
    assert.equal(totals.USD, 0);
    assert.equal(totals.GBP, 0);
  });

  it("includes custom currencies in the totals map", () => {
    const days = [day(1, [activity({ cost: 1200, currency: "PTS" })])];
    const totals = selectTripTotals(days, [
      { code: "PTS", label: "Points", symbol: "pts", isCustom: true },
    ]);
    assert.equal(totals.PTS, 1200);
    assert.equal(totals.JPY, 0);
  });
});

describe("selectDayTotals (per-day derived totals)", () => {
  it("sums only the given day's activities", () => {
    const d = day(1, [
      activity({ cost: 100000, currency: "JPY" }),
      activity({ cost: 420, currency: "USD" }),
    ]);
    const totals = selectDayTotals(d);
    assert.equal(totals.JPY, 100000);
    assert.equal(totals.USD, 420);
  });
});

describe("formatMoney", () => {
  it("formats the seeded totals with each currency's native precision", () => {
    assert.equal(formatMoney(1237300, "JPY"), "¥1,237,300");
    assert.equal(formatMoney(420, "USD"), "$420.00");
    assert.equal(formatMoney(420.5, "USD"), "$420.50");
  });

  it("prefixes custom currencies with their symbol", () => {
    assert.equal(
      formatMoney(1200, "PTS", [{ code: "PTS", label: "Points", symbol: "pts", isCustom: true }]),
      "pts 1,200",
    );
    assert.equal(formatMoney(50, "MIL", [{ code: "MIL", label: "Miles" }]), "MIL 50");
  });

  it("formats well-formed unknown codes generically without throwing", () => {
    // ICU separates the bare code from the amount with a non-breaking space.
    assert.match(formatMoney(10, "XYZ"), /^XYZ\s10\.00$/);
    assert.match(formatMoney(0, "XYZ"), /^XYZ\s0\.00$/);
  });

  it("falls back to a code prefix for malformed currency codes instead of throwing", () => {
    // Intl raises a RangeError for codes outside the well-formed 3-letter shape;
    // the formatter must swallow it and prefix with the code.
    assert.equal(formatMoney(10, "US"), "US 10");
    assert.equal(formatMoney(0, "!!"), "!! 0");
  });
});
