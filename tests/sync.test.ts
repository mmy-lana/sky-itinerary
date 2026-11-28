/**
 * Sync codec tests for the BATCH-01 data-layer math fixes:
 * - overnight wrap: an activity whose endTime is earlier than its startTime is
 *   valid (the range wraps past midnight); endTime === startTime is invalid;
 * - custom currency preservation: `isCustom` survives the compact round-trip
 *   used by share links.
 */
import assert from "node:assert";
import { describe, it } from "node:test";
import { compressItinerary, decompressItinerary } from "../lib/sync";
import type { ActivityItem, ItinerarySnapshot } from "../types/itinerary";

function activity(overrides: Partial<ActivityItem>): ActivityItem {
  return {
    id: "act_1",
    title: "Red-eye flight",
    category: "Flight",
    startTime: "23:30",
    endTime: "00:15",
    currency: "JPY",
    ...overrides,
  };
}

function snapshot(activities: ActivityItem[]): ItinerarySnapshot {
  return {
    metadata: {
      title: "Tokyo in Three Days",
      destination: "Tokyo, Japan",
      startDate: "2026-10-15",
    },
    days: [{ id: "day_1", dayNumber: 1, date: "2026-10-15", activities }],
    customCurrencies: [],
  };
}

function roundTrip(data: ItinerarySnapshot) {
  return decompressItinerary(compressItinerary(data));
}

describe("overnight-wrap validation", () => {
  it("accepts an activity whose endTime wraps past midnight", () => {
    const result = roundTrip(snapshot([activity({ startTime: "23:30", endTime: "00:15" })]));
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.data.days[0].activities[0].startTime, "23:30");
      assert.equal(result.data.days[0].activities[0].endTime, "00:15");
    }
  });

  it("accepts the narrowest overnight range (23:59 → 00:00)", () => {
    const result = roundTrip(snapshot([activity({ startTime: "23:59", endTime: "00:00" })]));
    assert.equal(result.ok, true);
  });

  it("still accepts ordinary same-day ranges", () => {
    const result = roundTrip(snapshot([activity({ startTime: "09:00", endTime: "09:30" })]));
    assert.equal(result.ok, true);
  });

  it("rejects an activity whose endTime equals its startTime", () => {
    const result = roundTrip(snapshot([activity({ startTime: "09:00", endTime: "09:00" })]));
    assert.deepEqual(result, { ok: false, reason: "invalid" });
  });

  it("rejects malformed times", () => {
    const result = roundTrip(snapshot([activity({ startTime: "9:00", endTime: "10:00" })]));
    assert.deepEqual(result, { ok: false, reason: "invalid" });
  });
});

describe("custom currency round-trip", () => {
  it("preserves isCustom through the compact serializer", () => {
    const data: ItinerarySnapshot = {
      ...snapshot([activity({})]),
      customCurrencies: [
        { code: "PTS", label: "Points", symbol: "pts", isCustom: true },
        { code: "MIL", label: "Miles" },
      ],
    };
    const result = roundTrip(data);
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.data.customCurrencies, [
        { code: "PTS", label: "Points", symbol: "pts", isCustom: true },
        { code: "MIL", label: "Miles" },
      ]);
    }
  });
});

describe("payload failure modes", () => {
  it("reports an empty payload", () => {
    assert.deepEqual(decompressItinerary(""), { ok: false, reason: "empty" });
    assert.deepEqual(decompressItinerary("   "), { ok: false, reason: "empty" });
  });

  it("reports a corrupt payload", () => {
    const result = decompressItinerary("!!!!");
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.reason, "corrupt");
    }
  });

  it("reports a structurally invalid payload", () => {
    const malformed = {
      metadata: { title: "", destination: "Tokyo, Japan", startDate: "2026-10-15" },
      days: [],
    } as unknown as ItinerarySnapshot;
    const result = decompressItinerary(compressItinerary(malformed));
    assert.deepEqual(result, { ok: false, reason: "invalid" });
  });
});
