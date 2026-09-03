"use client";

import { useEffect, useRef } from "react";
import type { KeyboardEvent } from "react";
import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { cn } from "@/lib/utils";
import type { DayPlan } from "@/types/itinerary";
import { SortableDayTab } from "@/features/itinerary/components/dnd/SortableDayTab";

export interface DayTabsProps {
  days: DayPlan[];
  activeDayId: string;
  dayTotalLabels: Record<string, string>;
  onSelectDay: (dayId: string) => void;
  className?: string;
}

export function DayTabs({
  days,
  activeDayId,
  dayTotalLabels,
  onSelectDay,
  className,
}: DayTabsProps) {
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    const activeTab = tabRefs.current.get(activeDayId);
    activeTab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeDayId, days.length]);

  const handleTablistKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLElement && event.target.getAttribute("aria-pressed") === "true") {
      return;
    }
    if (days.length === 0) {
      return;
    }
    const currentIndex = days.findIndex((day) => day.id === activeDayId);
    let nextIndex = currentIndex === -1 ? 0 : currentIndex;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % days.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + days.length) % days.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = days.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const nextId = days[nextIndex].id;
    onSelectDay(nextId);
    tabRefs.current.get(nextId)?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Trip days"
      onKeyDown={handleTablistKeyDown}
      className={cn(
        "scrollbar-hidden -mx-1 flex gap-2 overflow-x-auto px-1 pb-2 pt-1",
        className,
      )}
    >
      <SortableContext
        id="days-tabs"
        items={days.map((day) => day.id)}
        strategy={horizontalListSortingStrategy}
      >
        {days.map((day) => (
          <SortableDayTab
            key={day.id}
            day={day}
            active={day.id === activeDayId}
            totalLabel={dayTotalLabels[day.id] ?? ""}
            onSelect={onSelectDay}
            tabRef={(element) => {
              if (element) {
                tabRefs.current.set(day.id, element);
              } else {
                tabRefs.current.delete(day.id);
              }
            }}
          />
        ))}
      </SortableContext>
    </div>
  );
}