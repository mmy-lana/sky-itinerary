"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CalendarDays, CalendarPlus, GripVertical, Plus, Trash2 } from "lucide-react";
import { cn, formatDayDate } from "@/lib/utils";
import type { ActivityItem, DayPlan } from "@/types/itinerary";
import { IconButton } from "@/components/ui/atoms/IconButton";
import { Button } from "@/components/ui/atoms/Button";
import { EmptyState } from "@/components/ui/atoms/EmptyState";
import { SortableActivity } from "@/features/itinerary/components/dnd/SortableActivity";
import type { DragHandleProps } from "@/features/itinerary/components/organisms/ActivityCard";

export interface DayColumnProps {
  day: DayPlan;
  variant: "column" | "timeline";
  dayTotalLabel: string;
  activeDragType: "activity" | "day" | null;
  activeOverDayId: string | null;
  dragHandleProps?: DragHandleProps;
  isDragging?: boolean;
  onAddActivity: (dayId: string) => void;
  onEditActivity: (activity: ActivityItem) => void;
  onDeleteActivity: (activity: ActivityItem) => void;
  onRemoveDay: (day: DayPlan) => void;
  onMoveToDay: (activity: ActivityItem) => void;
}

export function DayColumn({
  day,
  variant,
  dayTotalLabel,
  activeDragType,
  activeOverDayId,
  dragHandleProps,
  isDragging = false,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onRemoveDay,
  onMoveToDay,
}: DayColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: variant === "timeline" ? `${day.id}:body-mobile` : `${day.id}:body`,
    data: { type: "day-body", dayId: day.id },
  });

  const activityIds = day.activities.map((activity) => activity.id);

  const isTargeted =
    isOver || (activeDragType === "activity" && activeOverDayId === day.id);

  return (
    <section
      {...(variant === "timeline"
        ? { id: `day-panel-${day.id}`, role: "tabpanel", "aria-labelledby": `day-tab-${day.id}` }
        : {})}
      aria-label={`Day ${day.dayNumber}`}
      className={cn(
        "scroll-mt-32",
        variant === "column" &&
          "flex h-full min-h-0 flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm",
        isDragging && variant === "column" && "shadow-lg ring-2 ring-sky-400/50",
      )}
    >
      <header
        className={cn(
          variant === "column"
            ? "flex items-center gap-2 border-b border-slate-200/80 px-3 py-3"
            : "flex items-center gap-2 px-2 pb-3",
        )}
      >
        {dragHandleProps ? (
          <button
            type="button"
            {...dragHandleProps.attributes}
            {...(dragHandleProps.listeners ?? {})}
            aria-label={`Reorder Day ${day.dayNumber}`}
            className={cn(
              "flex h-11 w-9 shrink-0 cursor-grab items-center justify-center self-stretch rounded-lg text-slate-400",
              "transition-colors hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50",
              "lg:h-9 lg:w-7",
            )}
          >
            <GripVertical aria-hidden="true" className="h-5 w-5" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-slate-900">Day {day.dayNumber}</h2>
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{formatDayDate(day.date)}</span>
          </p>
        </div>
        {dayTotalLabel ? (
          <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
            {dayTotalLabel}
          </span>
        ) : null}
        <IconButton
          size="sm"
          variant="destructive"
          ariaLabel={`Remove Day ${day.dayNumber}`}
          icon={Trash2}
          onClick={() => onRemoveDay(day)}
        />
      </header>

      <div
        ref={setNodeRef}
        className={cn(
          "flex-1",
          variant === "timeline" ? "px-1" : "space-y-2 p-3",
          day.activities.length === 0 && "min-h-[140px]",
          isTargeted &&
            "rounded-b-2xl bg-sky-50/50 ring-2 ring-inset ring-sky-400 transition-all duration-150",
        )}
      >
        {variant === "timeline" ? (
          <div className="relative">
            {day.activities.length > 0 ? (
              <div
                aria-hidden="true"
                className="absolute bottom-3 left-[15px] top-[23px] w-0.5 rounded-full bg-sky-100"
              />
            ) : null}
            <div className="relative space-y-3">
              <SortableContext
                id={day.id}
                items={activityIds}
                strategy={verticalListSortingStrategy}
              >
                {day.activities.map((activity) => (
                  <div key={activity.id} className="relative pl-7">
                    <span
                      aria-hidden="true"
                      className="absolute left-[11px] top-[18px] h-2.5 w-2.5 rounded-full border-2 border-sky-200 bg-white"
                    />
                    <SortableActivity
                      activity={activity}
                      dayId={day.id}
                      onEdit={onEditActivity}
                      onDelete={onDeleteActivity}
                      onMove={onMoveToDay}
                    />
                  </div>
                ))}
              </SortableContext>
              {day.activities.length === 0 ? (
                <div className="pl-7">
                  <EmptyState
                    icon={CalendarPlus}
                    title={`Day ${day.dayNumber} is open`}
                    description="Drop an activity here or add one below."
                  />
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            <SortableContext
              id={day.id}
              items={activityIds}
              strategy={verticalListSortingStrategy}
            >
              {day.activities.map((activity) => (
                <SortableActivity
                  key={activity.id}
                  activity={activity}
                  dayId={day.id}
                  onEdit={onEditActivity}
                  onDelete={onDeleteActivity}
                  onMove={onMoveToDay}
                />
              ))}
            </SortableContext>
            {day.activities.length === 0 ? (
              <EmptyState
                icon={CalendarPlus}
                title="No activities yet"
                description="Drop an activity here or add one below."
              />
            ) : null}
          </>
        )}
      </div>

      <footer className={cn(variant === "column" ? "p-3" : "px-2 pb-2 pt-3")}>
        <Button
          variant="ghost"
          className="w-full"
          leadingIcon={Plus}
          onClick={() => onAddActivity(day.id)}
        >
          Add Activity
        </Button>
      </footer>
    </section>
  );
}