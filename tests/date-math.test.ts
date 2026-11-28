/**
 * Date-math battery for the itinerary's numeric core.
 *
 * Covers the BATCH-01 math domains:
 * - overnight wrap ("lands before it takes off"): an endTime earlier than the
 *   startTime is a valid range that wraps past midnight;
 * - DST invariance: labels and durations must not depend on the host timezone
 *   or on DST shifts of the reference day (including hours skipped by a
 *   spring-forward transition).
 *
 * Every assertion runs under five timezones (the ×5-TZ battery), and the
 * DST-skip regressions freeze the clock on real spring-forward days.
 */
import assert from "node:assert";
import { afterEach, describe, it, mock } from "node:test";
import { formatDayDate, formatDurationLabel, formatTimeLabel, shiftISODate } from "../lib/utils";

const TIMEZONES = [
  "UTC",
  "America/New_York", // US DST, whole-hour offset
  "Europe/Berlin", // EU DST, different transition dates
  "Asia/Kolkata", // half-hour offset, no DST
  "Australia/Lord_Howe", // 30-minute DST shift
];

const originalTZ = process.env.TZ;

afterEach(() => {
  mock.timers.reset();
  if (originalTZ === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTZ;
  }
});

function forEachTimeZone(body: (tz: string) => void): void {
  for (const tz of TIMEZONES) {
    body(tz);
  }
}

describe("formatDurationLabel (same-day ranges)", () => {
  it("formats sub-hour durations in minutes", () => {
    assert.equal(formatDurationLabel("09:00", "09:30"), "30m");
    assert.equal(formatDurationLabel("09:00", "09:01"), "1m");
  });

  it("formats whole hours without a minute remainder", () => {
    assert.equal(formatDurationLabel("09:00", "11:00"), "2h");
  });

  it("formats mixed hour/minute durations", () => {
    assert.equal(formatDurationLabel("09:00", "11:30"), "2h 30m");
  });

  it("formats the full-day edge", () => {
    assert.equal(formatDurationLabel("00:00", "23:59"), "23h 59m");
  });
});

describe("formatDurationLabel (overnight wrap)", () => {
  it("wraps a red-eye range that ends before it starts", () => {
    assert.equal(formatDurationLabel("23:30", "00:15"), "45m");
    assert.equal(formatDurationLabel("22:00", "01:30"), "3h 30m");
    assert.equal(formatDurationLabel("23:00", "01:00"), "2h");
  });

  it("wraps the narrowest range across midnight", () => {
    assert.equal(formatDurationLabel("23:59", "00:01"), "2m");
    assert.equal(formatDurationLabel("00:01", "00:00"), "23h 59m");
  });
});

describe("formatTimeLabel (12-hour wall-clock labels)", () => {
  it("renders AM/PM labels matching the typed input", () => {
    assert.equal(formatTimeLabel("09:00"), "9:00 AM");
    assert.equal(formatTimeLabel("09:05"), "9:05 AM");
    assert.equal(formatTimeLabel("13:05"), "1:05 PM");
    assert.equal(formatTimeLabel("23:59"), "11:59 PM");
  });

  it("anchors the noon/midnight edges", () => {
    assert.equal(formatTimeLabel("00:00"), "12:00 AM");
    assert.equal(formatTimeLabel("00:05"), "12:05 AM");
    assert.equal(formatTimeLabel("12:00"), "12:00 PM");
    assert.equal(formatTimeLabel("12:30"), "12:30 PM");
  });

  it("renders the DST-skipped hour exactly as typed", () => {
    // 02:30 is skipped by spring-forward in America/New_York and Europe/Berlin
    // on their transition days: a Date-based formatter would drift to 3:30 AM.
    assert.equal(formatTimeLabel("02:30"), "2:30 AM");
    assert.equal(formatTimeLabel("02:00"), "2:00 AM");
    assert.equal(formatTimeLabel("02:59"), "2:59 AM");
  });
});

describe("shiftISODate (day continuity)", () => {
  it("crosses month and year boundaries", () => {
    assert.equal(shiftISODate("2026-10-31", 1), "2026-11-01");
    assert.equal(shiftISODate("2026-12-31", 1), "2027-01-01");
    assert.equal(shiftISODate("2026-01-01", -1), "2025-12-31");
  });

  it("keeps calendar days across leap boundaries", () => {
    assert.equal(shiftISODate("2028-02-28", 1), "2028-02-29");
    assert.equal(shiftISODate("2027-02-28", 1), "2027-03-01");
    assert.equal(shiftISODate("2026-10-15", 3), "2026-10-18");
    assert.equal(shiftISODate("2026-10-18", -3), "2026-10-15");
  });

  it("keeps calendar days across DST transitions", () => {
    // US spring-forward (25h day) and fall-back (25h day) must still advance
    // exactly one calendar date.
    assert.equal(shiftISODate("2026-03-08", 1), "2026-03-09");
    assert.equal(shiftISODate("2026-11-01", 1), "2026-11-02");
    assert.equal(shiftISODate("2026-03-29", 1), "2026-03-30");
    assert.equal(shiftISODate("2026-10-25", 1), "2026-10-26");
  });
});

describe("formatDayDate", () => {
  it("labels the seeded trip day consistently", () => {
    assert.equal(formatDayDate("2026-10-15"), "Thu, Oct 15");
    assert.equal(formatDayDate("2026-01-01"), "Thu, Jan 1");
  });
});

describe("×5-TZ battery (host-timezone invariance)", () => {
  it("formatTimeLabel is identical in every timezone", () => {
    forEachTimeZone((tz) => {
      process.env.TZ = tz;
      assert.equal(formatTimeLabel("02:30"), "2:30 AM", `TZ=${tz}`);
      assert.equal(formatTimeLabel("00:00"), "12:00 AM", `TZ=${tz}`);
      assert.equal(formatTimeLabel("23:59"), "11:59 PM", `TZ=${tz}`);
      assert.equal(formatTimeLabel("11:59"), "11:59 AM", `TZ=${tz}`);
    });
  });

  it("formatDurationLabel is identical in every timezone", () => {
    forEachTimeZone((tz) => {
      process.env.TZ = tz;
      assert.equal(formatDurationLabel("02:00", "04:00"), "2h", `TZ=${tz}`);
      assert.equal(formatDurationLabel("22:00", "01:30"), "3h 30m", `TZ=${tz}`);
      assert.equal(formatDurationLabel("23:30", "00:15"), "45m", `TZ=${tz}`);
      assert.equal(formatDurationLabel("00:00", "23:59"), "23h 59m", `TZ=${tz}`);
    });
  });

  it("shiftISODate is identical in every timezone", () => {
    forEachTimeZone((tz) => {
      process.env.TZ = tz;
      assert.equal(shiftISODate("2026-03-08", 1), "2026-03-09", `TZ=${tz}`);
      assert.equal(shiftISODate("2026-11-01", 1), "2026-11-02", `TZ=${tz}`);
      assert.equal(shiftISODate("2026-12-31", 1), "2027-01-01", `TZ=${tz}`);
    });
  });

  it("formatDayDate is identical in every timezone", () => {
    forEachTimeZone((tz) => {
      process.env.TZ = tz;
      assert.equal(formatDayDate("2026-10-15"), "Thu, Oct 15", `TZ=${tz}`);
      assert.equal(formatDayDate("2026-03-09"), "Mon, Mar 9", `TZ=${tz}`);
    });
  });
});

describe("frozen DST-day regressions (reference day inside a spring-forward shift)", () => {
  it("US spring-forward day (America/New_York, 2026-03-08)", () => {
    process.env.TZ = "America/New_York";
    mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-03-08T06:30:00Z") });
    // A Date-based formatter would map 02:30 to the skipped hour and render
    // 3:30 AM; the wall-clock formatter must echo the typed input.
    assert.equal(formatTimeLabel("02:30"), "2:30 AM");
    assert.equal(formatDurationLabel("02:00", "04:00"), "2h");
    assert.equal(formatDurationLabel("23:30", "00:15"), "45m");
  });

  it("EU spring-forward day (Europe/Berlin, 2026-03-29)", () => {
    process.env.TZ = "Europe/Berlin";
    mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-03-29T00:30:00Z") });
    assert.equal(formatTimeLabel("02:30"), "2:30 AM");
    assert.equal(formatDurationLabel("02:00", "04:00"), "2h");
  });

  it("fall-back day keeps overnight wrap arithmetic (America/New_York, 2026-11-01)", () => {
    process.env.TZ = "America/New_York";
    mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-01T05:30:00Z") });
    assert.equal(formatDurationLabel("22:00", "01:30"), "3h 30m");
    assert.equal(formatDurationLabel("01:00", "00:59"), "23h 59m");
  });
});
