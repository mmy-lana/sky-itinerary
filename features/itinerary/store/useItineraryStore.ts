"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { arrayMove } from "@dnd-kit/sortable";
import type {
  ActivityCategory,
  CurrencyDefinition,
  DayPlan,
  ItinerarySnapshot,
  ItineraryStore,
} from "@/types/itinerary";
import { CURRENCY_CODES, MAX_DAYS, STORAGE_KEY } from "@/lib/constants";
import { createId, shiftISODate } from "@/lib/utils";

const SEED_START_DATE = "2026-10-15";

interface SeedActivity {
  title: string;
  category: ActivityCategory;
  startTime: string;
  endTime: string;
  location?: string;
  notes?: string;
  cost?: number;
  currency: string;
}

const SEED_ACTIVITIES: Record<string, SeedActivity[]> = {
  day1: [
    {
      title: "Concierge briefing at The Peninsula",
      category: "Meeting",
      startTime: "09:00",
      endTime: "09:30",
      location: "The Peninsula Tokyo, Marunouchi",
      notes: "Private welcome desk; keys and dinner reservations handed over.",
      cost: 12000,
      currency: "JPY",
    },
    {
      title: "JAL First Class, JFK to NRT",
      category: "Flight",
      startTime: "10:55",
      endTime: "14:45",
      location: "JFK Terminal 8",
      notes: "Seat 2A; first-class lounge access included.",
      cost: 780000,
      currency: "JPY",
    },
    {
      title: "Private chauffeur transfer to Otemachi",
      category: "Transport",
      startTime: "15:15",
      endTime: "16:30",
      location: "Narita Airport to Otemachi",
      notes: "Driver holds a name board at arrivals.",
      cost: 32000,
      currency: "JPY",
    },
    {
      title: "Check-in, Aman Tokyo (Palace View suite)",
      category: "Lodging",
      startTime: "16:30",
      endTime: "17:00",
      location: "Aman Tokyo, Otemachi",
      notes: "Early check-in confirmed; breakfast included.",
      cost: 210000,
      currency: "JPY",
    },
    {
      title: "Kaiseki dinner at Kanda",
      category: "Food",
      startTime: "19:00",
      endTime: "21:30",
      location: "Kanda, Ginza",
      notes: "Reservation held in the name of the concierge.",
      cost: 48000,
      currency: "JPY",
    },
  ],
  day2: [
    {
      title: "Tsukiji outer market breakfast tour",
      category: "Food",
      startTime: "08:00",
      endTime: "09:30",
      location: "Tsukiji Outer Market",
      notes: "Meet the guide at the Kachidoki gate.",
      cost: 9800,
      currency: "JPY",
    },
    {
      title: "Meiji Shrine and Yoyogi morning walk",
      category: "Sightseeing",
      startTime: "10:00",
      endTime: "11:30",
      location: "Shibuya",
      notes: "Comfortable shoes recommended.",
      currency: "JPY",
    },
    {
      title: "Omakase lunch at Sushi Saito",
      category: "Food",
      startTime: "12:00",
      endTime: "13:30",
      location: "Ark Hills, Roppongi",
      notes: "Ten seats only; no photography at the counter.",
      cost: 55000,
      currency: "JPY",
    },
    {
      title: "Shibuya Sky at sunset",
      category: "Sightseeing",
      startTime: "17:00",
      endTime: "18:30",
      location: "Shibuya Sky",
      notes: "Advance timed ticket for the sunset window.",
      cost: 2500,
      currency: "JPY",
    },
  ],
  day3: [
    {
      title: "Helicopter cruise over Tokyo Bay",
      category: "Sightseeing",
      startTime: "10:00",
      endTime: "10:45",
      location: "Tokyo Heliport",
      notes: "30-minute cruise; weather permitting.",
      cost: 420,
      currency: "USD",
    },
    {
      title: "Farewell dinner at Ryugin",
      category: "Food",
      startTime: "19:00",
      endTime: "22:00",
      location: "Roppongi",
      notes: "Tasting menu; notify dietary requirements in advance.",
      cost: 60000,
      currency: "JPY",
    },
    {
      title: "Limousine transfer to Haneda",
      category: "Transport",
      startTime: "22:30",
      endTime: "23:15",
      location: "Roppongi to Haneda Airport",
      notes: "Pickup at the hotel entrance at 22:20.",
      cost: 28000,
      currency: "JPY",
    },
  ],
};

function createSeedItinerary(): ItinerarySnapshot {
  const dayIds = ["day_1", "day_2", "day_3"];
  const daySeeds = [SEED_ACTIVITIES.day1, SEED_ACTIVITIES.day2, SEED_ACTIVITIES.day3];

  return {
    metadata: {
      title: "Tokyo Luxury Tour",
      destination: "Tokyo, Japan",
      startDate: SEED_START_DATE,
    },
    days: daySeeds.map((seedActivities, index) => ({
      id: dayIds[index],
      dayNumber: index + 1,
      date: shiftISODate(SEED_START_DATE, index),
      activities: seedActivities.map((seed, activityIndex) => ({
        id: `act_d${index + 1}_${activityIndex + 1}`,
        ...seed,
      })),
    })),
  };
}

const seedItinerary = createSeedItinerary();

export function selectTripTotals(
  days: DayPlan[],
  customCurrencies: CurrencyDefinition[] = [],
): Record<string, number> {
  const totals: Record<string, number> = {};
  const seeded = new Set<string>();
  for (const code of CURRENCY_CODES) {
    totals[code] = 0;
    seeded.add(code.toUpperCase());
  }
  for (const currency of customCurrencies) {
    if (seeded.has(currency.code.toUpperCase())) {
      continue;
    }
    seeded.add(currency.code.toUpperCase());
    totals[currency.code] = 0;
  }
  for (const day of days) {
    for (const activity of day.activities) {
      if (activity.cost !== undefined) {
        totals[activity.currency] = (totals[activity.currency] ?? 0) + activity.cost;
      }
    }
  }
  return totals;
}

export function selectDayTotals(
  day: DayPlan,
  customCurrencies: CurrencyDefinition[] = [],
): Record<string, number> {
  const totals: Record<string, number> = {};
  const seeded = new Set<string>();
  for (const code of CURRENCY_CODES) {
    totals[code] = 0;
    seeded.add(code.toUpperCase());
  }
  for (const currency of customCurrencies) {
    if (seeded.has(currency.code.toUpperCase())) {
      continue;
    }
    seeded.add(currency.code.toUpperCase());
    totals[currency.code] = 0;
  }
  for (const activity of day.activities) {
    if (activity.cost !== undefined) {
      totals[activity.currency] = (totals[activity.currency] ?? 0) + activity.cost;
    }
  }
  return totals;
}

export function selectActivityCount(days: DayPlan[]): number {
  return days.reduce((total, day) => total + day.activities.length, 0);
}

function resequenceDays(days: DayPlan[], startDate: string): DayPlan[] {
  return days.map((day, index) => ({
    ...day,
    dayNumber: index + 1,
    date: shiftISODate(startDate, index),
  }));
}

export const useItineraryStore = create<ItineraryStore>()(
  persist(
    (set, get) => ({
      metadata: seedItinerary.metadata,
      days: seedItinerary.days,
      customCurrencies: [],

      reorderDays: (activeId, overId) => {
        const { days, metadata } = get();
        const activeIndex = days.findIndex((day) => day.id === activeId);
        const overIndex = days.findIndex((day) => day.id === overId);
        if (activeIndex === -1 || overIndex === -1 || activeIndex === overIndex) {
          return;
        }
        const reordered = arrayMove(days, activeIndex, overIndex);
        set({ days: resequenceDays(reordered, metadata.startDate) });
      },

      reorderActivities: (dayId, activeId, overId) => {
        const { days } = get();
        const dayIndex = days.findIndex((day) => day.id === dayId);
        if (dayIndex === -1) {
          return;
        }
        const activities = days[dayIndex].activities;
        const activeIndex = activities.findIndex((activity) => activity.id === activeId);
        const overIndex = activities.findIndex((activity) => activity.id === overId);
        if (activeIndex === -1 || overIndex === -1 || activeIndex === overIndex) {
          return;
        }
        const nextDays = days.slice();
        nextDays[dayIndex] = {
          ...days[dayIndex],
          activities: arrayMove(activities, activeIndex, overIndex),
        };
        set({ days: nextDays });
      },

      moveActivityToDay: (activityId, targetDayId, targetIndex) => {
        const { days } = get();
        const sourceDay = days.find((day) =>
          day.activities.some((activity) => activity.id === activityId),
        );
        const targetDay = days.find((day) => day.id === targetDayId);
        if (!sourceDay || !targetDay) {
          return;
        }

        const activity = sourceDay.activities.find((item) => item.id === activityId);
        if (!activity) {
          return;
        }

        // Case A: Dropping within the SAME day
        if (sourceDay.id === targetDay.id) {
          if (targetIndex === undefined) {
            return; // Already in this day at the current position
          }
          const currentIndex = sourceDay.activities.findIndex((item) => item.id === activityId);
          if (currentIndex === -1 || currentIndex === targetIndex) {
            return;
          }
          const reordered = arrayMove(sourceDay.activities, currentIndex, targetIndex);
          set({
            days: days.map((day) =>
              day.id === sourceDay.id ? { ...day, activities: reordered } : day,
            ),
          });
          return;
        }

        // Case B: Moving to a DIFFERENT day
        const sourceActivities = sourceDay.activities.filter((item) => item.id !== activityId);
        const targetActivitiesWithoutMoved = targetDay.activities.filter(
          (item) => item.id !== activityId,
        );
        const insertIndex =
          targetIndex === undefined
            ? targetActivitiesWithoutMoved.length
            : Math.max(
                0,
                Math.min(targetIndex, targetActivitiesWithoutMoved.length),
              );
        const targetActivities = [
          ...targetActivitiesWithoutMoved.slice(0, insertIndex),
          activity,
          ...targetActivitiesWithoutMoved.slice(insertIndex),
        ];

        set({
          days: days.map((day) => {
            if (day.id === sourceDay.id) {
              return { ...day, activities: sourceActivities };
            }
            if (day.id === targetDay.id) {
              return { ...day, activities: targetActivities };
            }
            return day;
          }),
        });
      },

      addDay: () => {
        const { days, metadata } = get();
        if (days.length >= MAX_DAYS) {
          return;
        }
        const newDay: DayPlan = {
          id: createId("day"),
          dayNumber: days.length + 1,
          date: shiftISODate(metadata.startDate, days.length),
          activities: [],
        };
        set({ days: [...days, newDay] });
      },

      removeDay: (dayId) => {
        const { days, metadata } = get();
        if (days.length <= 1) {
          return;
        }
        set({ days: resequenceDays(days.filter((day) => day.id !== dayId), metadata.startDate) });
      },

      addActivity: (dayId, draft) => {
        const { days } = get();
        const dayIndex = days.findIndex((day) => day.id === dayId);
        if (dayIndex === -1) {
          return;
        }
        const nextDays = days.slice();
        nextDays[dayIndex] = {
          ...days[dayIndex],
          activities: [...days[dayIndex].activities, { ...draft, id: createId("act") }],
        };
        set({ days: nextDays });
      },

      updateActivity: (activityId, patch) => {
        const { days } = get();
        const nextDays = days.map((day) => ({
          ...day,
          activities: day.activities.map((activity) =>
            activity.id === activityId ? { ...activity, ...patch } : activity,
          ),
        }));
        set({ days: nextDays });
      },

      deleteActivity: (activityId) => {
        const { days } = get();
        const nextDays = days.map((day) => ({
          ...day,
          activities: day.activities.filter((activity) => activity.id !== activityId),
        }));
        set({ days: nextDays });
      },

      loadItinerary: (data: ItinerarySnapshot) => {
        set({
          metadata: { ...data.metadata },
          days: data.days.map((day) => ({ ...day, activities: [...day.activities] })),
          customCurrencies: data.customCurrencies
            ? data.customCurrencies.map((currency) => ({ ...currency }))
            : get().customCurrencies,
        });
      },

      updateMetadata: (patch) => {
        const { metadata, days } = get();
        const nextMetadata = { ...metadata, ...patch };
        const nextStartDate = patch.startDate ?? metadata.startDate;
        // If start date changed, resequence all day dates sequentially
        const nextDays = patch.startDate ? resequenceDays(days, nextStartDate) : days;
        set({ metadata: nextMetadata, days: nextDays });
      },

      addCustomCurrency: (currency) => {
        const { customCurrencies } = get();
        const normalizedCode = currency.code.trim().toUpperCase();
        const matchesStandard = CURRENCY_CODES.some(
          (code) => code.toUpperCase() === normalizedCode,
        );
        const matchesCustom = customCurrencies.some(
          (existing) => existing.code.toUpperCase() === normalizedCode,
        );
        if (matchesStandard || matchesCustom) {
          return;
        }
        set({
          customCurrencies: [...customCurrencies, { ...currency, code: normalizedCode }],
        });
      },

      removeCustomCurrency: (code) => {
        const { customCurrencies } = get();
        set({
          customCurrencies: customCurrencies.filter((currency) => currency.code !== code),
        });
      },

      resetToDefault: () => {
        const freshSeed = createSeedItinerary();
        set({
          metadata: freshSeed.metadata,
          days: freshSeed.days.map((day) => ({ ...day, activities: [...day.activities] })),
          customCurrencies: [],
        });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(() => localStorage),
      migrate: (persisted, version) =>
        version < 2
          ? { ...(persisted as object), customCurrencies: [] }
          : (persisted as object),
      partialize: (state) => ({
        metadata: state.metadata,
        days: state.days,
        customCurrencies: state.customCurrencies,
      }),
      skipHydration: true,
    },
  ),
);

export function useCustomCurrencies(): CurrencyDefinition[] {
  return useItineraryStore((state) => state.customCurrencies);
}