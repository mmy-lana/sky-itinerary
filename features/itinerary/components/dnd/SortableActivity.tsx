"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/types/itinerary";
import { ActivityCard } from "@/features/itinerary/components/organisms/ActivityCard";

export interface SortableActivityProps {
  activity: ActivityItem;
  dayId: string;
  onEdit: (activity: ActivityItem) => void;
  onDelete: (activity: ActivityItem) => void;
  onMove: (activity: ActivityItem) => void;
}

export function SortableActivity({
  activity,
  dayId,
  onEdit,
  onDelete,
  onMove,
}: SortableActivityProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: activity.id,
    data: { type: "activity", dayId },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative", isDragging && "z-10 opacity-60")}
    >
      <ActivityCard
        activity={activity}
        onEdit={onEdit}
        onDelete={onDelete}
        onMoveToDay={onMove}
        dragHandleProps={{ attributes, listeners }}
        isDragging={isDragging}
      />
    </div>
  );
}