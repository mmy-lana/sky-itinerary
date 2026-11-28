"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { RefCallback } from "react";
import { cn, formatDayDate, mergeRefs } from "@/lib/utils";
import type { DayPlan } from "@/types/itinerary";

export interface SortableDayTabProps {
  day: DayPlan;
  active: boolean;
  totalLabel: string;
  onSelect: (dayId: string) => void;
  tabRef: RefCallback<HTMLButtonElement>;
}

export function SortableDayTab({
  day,
  active,
  totalLabel,
  onSelect,
  tabRef,
}: SortableDayTabProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } =
    useSortable({
      id: `${day.id}:tab`,
      data: { type: "day-tab", dayId: day.id },
    });

  return (
    <button
      type="button"
      ref={mergeRefs(setNodeRef, tabRef)}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      role="tab"
      id={`day-tab-${day.id}`}
      aria-selected={active}
      aria-controls={`day-panel-${day.id}`}
      tabIndex={active ? 0 : -1}
      onClick={() => onSelect(day.id)}
      className={cn(
        "flex h-11 shrink-0 cursor-grab items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium tabular-nums",
        "transition-colors active:cursor-grabbing",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-50",
        active
          ? "border-jade-600 bg-jade-600 text-white shadow-sm"
          : "border-ink-200 bg-white text-ink-600 hover:bg-ink-50",
        isDragging && "opacity-70 shadow-lg ring-2 ring-jade-400/50",
        isOver && "ring-2 ring-jade-400/70",
      )}
    >
      <span className="font-semibold">Day {day.dayNumber}</span>
      <span aria-hidden="true" className={active ? "text-jade-100" : "text-ink-400"}>
        ·
      </span>
      <span className={active ? "text-jade-100" : "text-ink-400"}>
        {formatDayDate(day.date)}
      </span>
      {totalLabel ? (
        <>
          <span aria-hidden="true" className={active ? "text-jade-100" : "text-ink-400"}>
            ·
          </span>
          <span className={active ? "text-white" : "text-ink-900"}>{totalLabel}</span>
        </>
      ) : null}
    </button>
  );
}