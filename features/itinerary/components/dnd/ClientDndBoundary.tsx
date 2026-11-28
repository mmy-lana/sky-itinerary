"use client";

import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { DraggableAttributes } from "@dnd-kit/core";
import { CalendarDays, CalendarPlus, GripVertical, Plus, Trash2 } from "lucide-react";
import { cn, formatDayDate } from "@/lib/utils";
import type { CurrencyDefinition, DayPlan, TripMetadata } from "@/types/itinerary";
import { ActivityCard } from "@/features/itinerary/components/organisms/ActivityCard";
import { Button } from "@/components/ui/atoms/Button";
import { EmptyState } from "@/components/ui/atoms/EmptyState";
import { Header, type TripTotalStat } from "@/features/itinerary/components/organisms/Header";

export interface ClientDndBoundaryProps {
  skeleton: ReactNode;
  children: ReactNode;
}

const subscribe = () => () => {};

export function ClientDndBoundary({ skeleton, children }: ClientDndBoundaryProps) {
  // Hydration-safe mount guard: SSR and the hydration pass render the server
  // snapshot (skeleton), and React flips to the client snapshot (the live dnd
  // tree) after hydration — the swap is a normal update, not a hydration diff.
  const isMounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return isMounted ? children : skeleton;
}

export interface TripBoardSkeletonProps {
  metadata: TripMetadata;
  days: DayPlan[];
  activeDayId: string;
  tripTotals: TripTotalStat[];
  dayTotalLabels: Record<string, string>;
  customCurrencies: CurrencyDefinition[];
  onAddDay: () => void;
  onSyncShare: () => void;
  onOpenSettings: () => void;
  onEditMetadata: () => void;
}

// Inert pre-mount drag handles: an empty attributes object spreads to nothing in
// the DOM (no dnd-kit accessibility attributes on the SSR frame), and undefined
// listeners leave the handle non-interactive until the boundary mounts the real
// dnd tree. The cast is required because DraggableAttributes declares every
// member as required in @dnd-kit/core 6.3.1.
const MOCK_DRAG_HANDLE_PROPS = {
  attributes: {} as DraggableAttributes,
  listeners: undefined,
};

function mockHandleButton(label: string) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "hidden lg:flex h-9 w-7 shrink-0 cursor-grab items-center justify-center self-stretch rounded-lg text-ink-400",
      )}
    >
      <GripVertical aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}

function mockRemoveSpacer() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brick-200 text-brick-600 lg:h-8 lg:w-8"
    >
      <Trash2 aria-hidden="true" className="h-5 w-5" />
    </span>
  );
}

export function TripBoardSkeleton({
  metadata,
  days,
  activeDayId,
  tripTotals,
  dayTotalLabels,
  customCurrencies,
  onAddDay,
  onSyncShare,
  onOpenSettings,
  onEditMetadata,
}: TripBoardSkeletonProps) {
  const activityCount = days.reduce((total, day) => total + day.activities.length, 0);
  const activeDay = days.find((day) => day.id === activeDayId) ?? days[0];

  return (
    <div className="min-h-dvh overflow-x-clip">
      <div className="sticky top-0 z-40">
        <Header
          metadata={metadata}
          tripTotals={tripTotals}
          dayCount={days.length}
          activityCount={activityCount}
          customCurrencies={customCurrencies}
          onAddDay={onAddDay}
          onSyncShare={onSyncShare}
          onOpenSettings={onOpenSettings}
          onEditMetadata={onEditMetadata}
        />
        <div
          aria-hidden="true"
          className="scrollbar-hidden -mx-1 flex gap-2 overflow-x-auto border-b border-ink-200/80 bg-white/75 px-1 pb-2 pt-1 backdrop-blur-xl lg:hidden"
        >
          {days.map((day) => {
            const active = day.id === activeDay?.id;
            return (
              <span
                key={day.id}
                id={`day-tab-${day.id}`}
                className={cn(
                  "flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium tabular-nums",
                  active
                    ? "border-jade-600 bg-jade-600 text-white shadow-sm"
                    : "border-ink-200 bg-white text-ink-600",
                )}
              >
                <span className="font-semibold">Day {day.dayNumber}</span>
                <span aria-hidden="true" className={active ? "text-jade-100" : "text-ink-400"}>·</span>
                <span className={active ? "text-jade-100" : "text-ink-400"}>
                  {formatDayDate(day.date)}
                </span>
                {dayTotalLabels[day.id] ? (
                  <>
                    <span aria-hidden="true" className={active ? "text-jade-100" : "text-ink-400"}>·</span>
                    <span className={active ? "text-white" : "text-ink-900"}>
                      {dayTotalLabels[day.id]}
                    </span>
                  </>
                ) : null}
              </span>
            );
          })}
        </div>
      </div>

      <main
        id="main"
        tabIndex={-1}
        aria-busy="true"
        className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-4 sm:px-6 lg:pt-6"
      >
        {days.length === 0 ? (
          <EmptyState
            icon={CalendarPlus}
            title="No Trip Yet"
            description="Add a day to start building your itinerary."
            size="full"
          />
        ) : (
          <>
            <div className="hidden lg:block">
              <div className="scrollbar-thin flex gap-6 overflow-x-auto overscroll-x-contain pb-4">
                {days.map((day) => (
                  <section
                    key={day.id}
                    aria-label={`Day ${day.dayNumber}`}
                    className="flex h-full min-h-0 w-[340px] shrink-0 scroll-mt-32 flex-col rounded-2xl border border-ink-200/80 bg-white shadow-sm"
                  >
                    <header className="flex items-center gap-2 border-b border-ink-200/80 px-3 py-3">
                      {mockHandleButton(`Reorder Day ${day.dayNumber}`)}
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-sm font-semibold text-ink-900">
                          Day {day.dayNumber}
                        </h2>
                        <p className="flex items-center gap-1 text-xs text-ink-400">
                          <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{formatDayDate(day.date)}</span>
                        </p>
                      </div>
                      {dayTotalLabels[day.id] ? (
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">
                          {dayTotalLabels[day.id]}
                        </span>
                      ) : null}
                      {mockRemoveSpacer()}
                    </header>
                    <div className="flex-1 space-y-2 p-3">
                      {day.activities.map((activity) => (
                        <ActivityCard
                          key={activity.id}
                          activity={activity}
                          dragHandleProps={MOCK_DRAG_HANDLE_PROPS}
                        />
                      ))}
                      {day.activities.length === 0 ? (
                        <EmptyState
                          icon={CalendarPlus}
                          title="No activities yet"
                          description="Drop an activity here or add one below."
                        />
                      ) : null}
                    </div>
                    <footer className="p-3">
                      <Button variant="ghost" className="w-full" leadingIcon={Plus}>
                        Add Activity
                      </Button>
                    </footer>
                  </section>
                ))}
              </div>
            </div>

            <div className="lg:hidden">
              {activeDay ? (
                <section
                  id={`day-panel-${activeDay.id}`}
                  role="tabpanel"
                  aria-labelledby={`day-tab-${activeDay.id}`}
                  aria-label={`Day ${activeDay.dayNumber}`}
                  className="scroll-mt-32"
                >
                  <header className="flex items-center gap-2 px-2 pb-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-sm font-semibold text-ink-900">
                        Day {activeDay.dayNumber}
                      </h2>
                      <p className="flex items-center gap-1 text-xs text-ink-400">
                        <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{formatDayDate(activeDay.date)}</span>
                      </p>
                    </div>
                    {dayTotalLabels[activeDay.id] ? (
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">
                        {dayTotalLabels[activeDay.id]}
                      </span>
                    ) : null}
                    {mockRemoveSpacer()}
                  </header>
                  <div className="px-1">
                    <div className="relative">
                      {activeDay.activities.length > 0 ? (
                        <div
                          aria-hidden="true"
                          className="absolute bottom-3 left-[15px] top-[23px] w-0.5 rounded-full bg-jade-100"
                        />
                      ) : null}
                      <div className="relative space-y-3">
                        {activeDay.activities.map((activity) => (
                          <div key={activity.id} className="relative pl-7">
                            <span
                              aria-hidden="true"
                              className="absolute left-[11px] top-[18px] h-2.5 w-2.5 rounded-full border-2 border-jade-200 bg-white"
                            />
                            <ActivityCard
                              activity={activity}
                              dragHandleProps={MOCK_DRAG_HANDLE_PROPS}
                            />
                          </div>
                        ))}
                        {activeDay.activities.length === 0 ? (
                          <div className="pl-7">
                            <EmptyState
                              icon={CalendarPlus}
                              title={`Day ${activeDay.dayNumber} is open`}
                              description="Drop an activity here or add one below."
                            />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <footer className="px-2 pb-2 pt-3">
                    <Button variant="ghost" className="w-full" leadingIcon={Plus}>
                      Add Activity
                    </Button>
                  </footer>
                </section>
              ) : null}
            </div>
          </>
        )}
      </main>
    </div>
  );
}