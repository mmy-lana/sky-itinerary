"use client";

import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { CalendarX2 } from "lucide-react";
import type {
  ActivityItem,
  CurrencyDefinition,
  DayPlan,
  TripMetadata,
} from "@/types/itinerary";
import { EmptyState } from "@/components/ui/atoms/EmptyState";
import { Header, type TripTotalStat } from "@/features/itinerary/components/organisms/Header";
import { DayTabs } from "@/features/itinerary/components/organisms/DayTabs";
import { DayColumn } from "@/features/itinerary/components/organisms/DayColumn";
import { SortableDay } from "@/features/itinerary/components/dnd/SortableDay";
import { useMediaQuery } from "@/features/itinerary/hooks/useMediaQuery";

export interface TripBoardProps {
  metadata: TripMetadata;
  days: DayPlan[];
  activeDayId: string;
  activeDragType: "activity" | "day" | null;
  activeOverDayId: string | null;
  onSelectDay: (dayId: string) => void;
  onAddDay: () => void;
  onSyncShare: () => void;
  onAddActivity: (dayId: string) => void;
  onEditActivity: (activity: ActivityItem) => void;
  onDeleteActivity: (activity: ActivityItem) => void;
  onRemoveDay: (day: DayPlan) => void;
  onMoveToDay: (activity: ActivityItem) => void;
  tripTotals: TripTotalStat[];
  dayTotalLabels: Record<string, string>;
  customCurrencies: CurrencyDefinition[];
  onOpenSettings: () => void;
  onEditMetadata: () => void;
}

export function TripBoard({
  metadata,
  days,
  activeDayId,
  activeDragType,
  activeOverDayId,
  onSelectDay,
  onAddDay,
  onSyncShare,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onRemoveDay,
  onMoveToDay,
  tripTotals,
  dayTotalLabels,
  customCurrencies,
  onOpenSettings,
  onEditMetadata,
}: TripBoardProps) {
  const activityCount = days.reduce((total, day) => total + day.activities.length, 0);
  const activeDay = days.find((day) => day.id === activeDayId) ?? days[0];
  const isMobile = useMediaQuery("(max-width: 1023px)");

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
        {isMobile ? (
          <nav aria-label="Day navigation" className="lg:hidden">
            <DayTabs
              days={days}
              activeDayId={activeDay?.id ?? ""}
              dayTotalLabels={dayTotalLabels}
              onSelectDay={onSelectDay}
              className="border-b border-ink-200/80 bg-white/75 backdrop-blur-xl"
            />
          </nav>
        ) : null}
      </div>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-4 sm:px-6 lg:pt-6">
        {days.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title="No Trip Yet"
            description="Add a day to start building your itinerary."
            size="full"
          />
        ) : (
          <>
            {!isMobile ? (
              <div className="hidden lg:block">
                <SortableContext
                  id="days"
                  items={days.map((day) => day.id)}
                  strategy={horizontalListSortingStrategy}
                >
                  <div className="scrollbar-thin flex gap-6 overflow-x-auto overscroll-x-contain pb-4">
                    {days.map((day) => (
                      <SortableDay
                        key={day.id}
                        day={day}
                        dayTotalLabel={dayTotalLabels[day.id] ?? ""}
                        activeDragType={activeDragType}
                        activeOverDayId={activeOverDayId}
                        onAddActivity={onAddActivity}
                        onEditActivity={onEditActivity}
                        onDeleteActivity={onDeleteActivity}
                        onRemoveDay={onRemoveDay}
                        onMoveToDay={onMoveToDay}
                      />
                    ))}
                  </div>
                </SortableContext>
              </div>
            ) : null}

            {isMobile ? (
              <div className="lg:hidden">
                {activeDay ? (
                  <DayColumn
                    day={activeDay}
                    variant="timeline"
                    dayTotalLabel={dayTotalLabels[activeDay.id] ?? ""}
                    activeDragType={activeDragType}
                    activeOverDayId={activeOverDayId}
                    onAddActivity={onAddActivity}
                    onEditActivity={onEditActivity}
                    onDeleteActivity={onDeleteActivity}
                    onRemoveDay={onRemoveDay}
                    onMoveToDay={onMoveToDay}
                  />
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}