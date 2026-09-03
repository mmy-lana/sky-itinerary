"use client";

import { CalendarDays, X } from "lucide-react";
import { formatDayDate } from "@/lib/utils";
import type { ActivityItem, DayPlan } from "@/types/itinerary";
import { ModalFrame } from "@/components/ui/molecules/ModalFrame";
import { Button } from "@/components/ui/atoms/Button";
import { IconButton } from "@/components/ui/atoms/IconButton";

export interface MoveToDayDialogProps {
  activity: ActivityItem;
  days: DayPlan[];
  currentDayId: string;
  dayTotalLabels: Record<string, string>;
  onMove: (dayId: string) => void;
  onClose: () => void;
}

const HEADING_ID = "move-dialog-heading";

export function MoveToDayDialog({
  activity,
  days,
  currentDayId,
  dayTotalLabels,
  onMove,
  onClose,
}: MoveToDayDialogProps) {
  return (
    <ModalFrame labelledBy={HEADING_ID} onClose={onClose} panelClassName="max-w-md">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-5 pb-3 pt-5 sm:px-6">
        <div className="min-w-0">
          <h2
            id={HEADING_ID}
            className="text-balance text-base font-semibold text-slate-900"
          >
            Move {`"${activity.title}"`}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Pick the day to move this activity to.
          </p>
        </div>
        <IconButton size="sm" ariaLabel="Close move dialog" icon={X} onClick={onClose} />
      </div>

      <div className="space-y-2 px-5 py-4 sm:px-6">
        {days.map((day) =>
          day.id === currentDayId ? (
            <div
              key={day.id}
              role="group"
              aria-disabled="true"
              className="flex h-12 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 text-sm text-slate-400"
            >
              <span className="flex min-w-0 items-center gap-2">
                <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="font-semibold">Day {day.dayNumber}</span>
                <span className="truncate">{formatDayDate(day.date)}</span>
              </span>
              <span className="shrink-0 text-xs font-medium uppercase tracking-wide">
                Current
              </span>
            </div>
          ) : (
            <div key={day.id}>
              <Button
                variant="secondary"
                className="h-12 w-full justify-between"
                onClick={() => onMove(day.id)}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="font-semibold">Day {day.dayNumber}</span>
                  <span className="truncate text-slate-500">{formatDayDate(day.date)}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-slate-600">
                  {dayTotalLabels[day.id] ?? ""}
                </span>
              </Button>
            </div>
          ),
        )}
      </div>
    </ModalFrame>
  );
}