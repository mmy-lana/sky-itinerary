"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { ActivityItem, DayPlan } from "@/types/itinerary";
import { DayColumn } from "@/features/itinerary/components/organisms/DayColumn";

export interface SortableDayProps {
  day: DayPlan;
  dayTotalLabel: string;
  activeDragType: "activity" | "day" | null;
  activeOverDayId: string | null;
  onAddActivity: (dayId: string) => void;
  onEditActivity: (activity: ActivityItem) => void;
  onDeleteActivity: (activity: ActivityItem) => void;
  onRemoveDay: (day: DayPlan) => void;
  onMoveToDay: (activity: ActivityItem) => void;
}

export function SortableDay({
  day,
  dayTotalLabel,
  activeDragType,
  activeOverDayId,
  onAddActivity,
  onEditActivity,
  onDeleteActivity,
  onRemoveDay,
  onMoveToDay,
}: SortableDayProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: day.id,
    data: { type: "day" },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("w-[340px] shrink-0", isDragging && "z-10 opacity-70")}
    >
      <DayColumn
        day={day}
        variant="column"
        dayTotalLabel={dayTotalLabel}
        activeDragType={activeDragType}
        activeOverDayId={activeOverDayId}
        dragHandleProps={{ attributes, listeners }}
        isDragging={isDragging}
        onAddActivity={onAddActivity}
        onEditActivity={onEditActivity}
        onDeleteActivity={onDeleteActivity}
        onRemoveDay={onRemoveDay}
        onMoveToDay={onMoveToDay}
      />
    </div>
  );
}