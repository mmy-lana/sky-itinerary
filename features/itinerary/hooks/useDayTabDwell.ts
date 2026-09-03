"use client";

import { useEffect, useRef } from "react";
import type { DragOverEvent } from "@dnd-kit/core";
import { TAB_DWELL_DELAY_MS } from "@/lib/constants";

export interface DayTabDwellController {
  trackDragOver(event: DragOverEvent): void;
  reset(): void;
}

/**
 * Arms a single dwell timer while a dragged activity hovers over a day tab.
 * Switching the active day mid-drag lets the mobile timeline swap underneath
 * the DragOverlay without ending the drag. Only activity-over-day-tab events
 * on a day other than the current one qualify; any over-target change or
 * non-qualifying event clears and re-arms. `reset()` is wired into the
 * onDragEnd/onDragCancel handlers and the hook unmount cleanup.
 */
export function useDayTabDwell(
  activeDayId: string,
  switchDay: (dayId: string) => void,
  delayMs: number = TAB_DWELL_DELAY_MS,
): DayTabDwellController {
  const timerRef = useRef<number | null>(null);
  const activeDayIdRef = useRef(activeDayId);
  const switchDayRef = useRef(switchDay);

  useEffect(() => {
    activeDayIdRef.current = activeDayId;
    switchDayRef.current = switchDay;
  }, [activeDayId, switchDay]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    },
    [],
  );

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const armTimer = (dayId: string) => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      switchDayRef.current(dayId);
    }, delayMs);
  };

  const trackDragOver = (event: DragOverEvent) => {
    const activeData = event.active.data.current as { type?: string } | undefined;
    const overData = event.over?.data.current as
      | { type?: string; dayId?: string }
      | undefined;
    if (
      activeData?.type !== "activity" ||
      overData?.type !== "day-tab" ||
      !overData.dayId ||
      overData.dayId === activeDayIdRef.current
    ) {
      clearTimer();
      return;
    }
    armTimer(overData.dayId);
  };

  const reset = () => {
    clearTimer();
  };

  return { trackDragOver, reset };
}