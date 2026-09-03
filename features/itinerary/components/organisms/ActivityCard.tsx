"use client";

import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import { ArrowRightLeft, GripVertical, MapPin, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/types/itinerary";
import { CategoryBadge } from "@/features/itinerary/components/molecules/CategoryBadge";
import { TimeRange } from "@/components/ui/molecules/TimeRange";
import { MoneyText } from "@/components/ui/molecules/MoneyText";
import { IconButton } from "@/components/ui/atoms/IconButton";
import { useCustomCurrencies } from "@/features/itinerary/store/useItineraryStore";

export interface DragHandleProps {
  attributes: DraggableAttributes;
  listeners: DraggableSyntheticListeners;
}

export interface ActivityCardProps {
  activity: ActivityItem;
  onEdit?: (activity: ActivityItem) => void;
  onDelete?: (activity: ActivityItem) => void;
  onMoveToDay?: (activity: ActivityItem) => void;
  dragHandleProps?: DragHandleProps;
  isDragging?: boolean;
  isOverlay?: boolean;
}

export function ActivityCard({
  activity,
  onEdit,
  onDelete,
  onMoveToDay,
  dragHandleProps,
  isDragging = false,
  isOverlay = false,
}: ActivityCardProps) {
  const customCurrencies = useCustomCurrencies();

  return (
    <article
      className={cn(
        "group flex min-w-0 items-stretch gap-2 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm transition-shadow",
        isDragging &&
          "shadow-lg ring-2 ring-sky-400/50 motion-reduce:transition-none",
        isOverlay &&
          "cursor-grabbing ring-2 ring-sky-500 shadow-xl opacity-95",
      )}
    >
      {dragHandleProps ? (
        <button
          type="button"
          {...dragHandleProps.attributes}
          {...(dragHandleProps.listeners ?? {})}
          aria-label={`Reorder ${activity.title}`}
          className={cn(
            "hidden lg:flex h-9 w-7 shrink-0 cursor-grab items-center justify-center self-stretch rounded-lg text-slate-400",
            "transition-colors hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50",
          )}
        >
          <GripVertical aria-hidden="true" className="h-5 w-5" />
        </button>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <CategoryBadge category={activity.category} />
          <TimeRange startTime={activity.startTime} endTime={activity.endTime} showDuration />
        </div>
        <h3 className="mt-1.5 truncate text-sm font-semibold text-slate-900">{activity.title}</h3>
        {activity.location ? (
          <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-slate-500">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{activity.location}</span>
          </p>
        ) : null}
        {activity.notes ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">{activity.notes}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end justify-start gap-2">
        <div className="flex items-center gap-0.5 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
          {onMoveToDay ? (
            <IconButton
              size="sm"
              ariaLabel={`Move ${activity.title} to another day`}
              icon={ArrowRightLeft}
              onClick={() => onMoveToDay(activity)}
            />
          ) : null}
          {onEdit ? (
            <IconButton
              size="sm"
              ariaLabel={`Edit ${activity.title}`}
              icon={Pencil}
              onClick={() => onEdit(activity)}
            />
          ) : null}
          {onDelete ? (
            <IconButton
              size="sm"
              variant="destructive"
              ariaLabel={`Delete ${activity.title}`}
              icon={Trash2}
              onClick={() => onDelete(activity)}
            />
          ) : null}
        </div>
        <MoneyText
          amount={activity.cost}
          currency={activity.currency}
          customCurrencies={customCurrencies}
          className="whitespace-nowrap"
        />
      </div>
    </article>
  );
}