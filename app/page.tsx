"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type {
  ActivityDraft,
  ActivityItem,
  CurrencyDefinition,
  DayPlan,
} from "@/types/itinerary";
import { formatDayDate, formatMoney } from "@/lib/utils";
import { generateShareableUrl } from "@/lib/sync";
import {
  selectDayTotals,
  selectTripTotals,
  useItineraryStore,
} from "@/features/itinerary/store/useItineraryStore";
import { useHashItinerary } from "@/features/itinerary/hooks/useHashItinerary";
import { useDayTabDwell } from "@/features/itinerary/hooks/useDayTabDwell";
import { TripBoard } from "@/features/itinerary/components/templates/TripBoard";
import {
  ClientDndBoundary,
  TripBoardSkeleton,
} from "@/features/itinerary/components/dnd/ClientDndBoundary";
import { ActivityCard } from "@/features/itinerary/components/organisms/ActivityCard";
import { ActivityModal } from "@/features/itinerary/components/organisms/ActivityModal";
import { SyncModal } from "@/features/itinerary/components/organisms/SyncModal";
import { SettingsModal } from "@/features/itinerary/components/organisms/SettingsModal";
import { EditTripModal } from "@/features/itinerary/components/organisms/EditTripModal";
import { MoveToDayDialog } from "@/features/itinerary/components/organisms/MoveToDayDialog";
import { ConfirmDialog } from "@/components/ui/molecules/ConfirmDialog";

type ActiveDrag =
  | { kind: "activity"; activity: ActivityItem }
  | { kind: "day"; day: DayPlan }
  | null;

interface ActivityModalState {
  mode: "add" | "edit";
  dayId: string;
  activity?: ActivityItem;
}

type ConfirmTarget =
  | { kind: "remove-day"; day: DayPlan }
  | { kind: "delete-activity"; activity: ActivityItem }
  | null;

const DEFAULT_ADD_DRAFT: ActivityDraft = {
  title: "",
  category: "Sightseeing",
  startTime: "09:00",
  endTime: "10:00",
  currency: "JPY",
};

function toActivityDraft(activity: ActivityItem): ActivityDraft {
  return {
    title: activity.title,
    category: activity.category,
    startTime: activity.startTime,
    endTime: activity.endTime,
    location: activity.location,
    notes: activity.notes,
    cost: activity.cost,
    currency: activity.currency,
  };
}

function formatDayTotalsLabel(
  day: DayPlan,
  customCurrencies: CurrencyDefinition[],
): string {
  const totals = selectDayTotals(day, customCurrencies);
  const parts = Object.entries(totals)
    .filter(([, amount]) => amount > 0)
    .map(([code, amount]) => formatMoney(amount, code, customCurrencies));
  return parts.join(" + ");
}

const customCollisionStrategy: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    return pointerCollisions;
  }
  const rectCollisions = rectIntersection(args);
  if (rectCollisions.length > 0) {
    return rectCollisions;
  }
  return closestCorners(args);
};

function resolveOverDayId(
  over: { id: string | number; data: { current: unknown } } | null,
): string | null {
  if (!over) {
    return null;
  }
  const data = (over.data?.current ?? {}) as { type?: string; dayId?: string };
  if (data.type === "day") {
    return typeof over.id === "string" ? over.id : null;
  }
  if (data.type === "activity" || data.type === "day-body" || data.type === "day-tab") {
    return data.dayId ?? null;
  }
  return null;
}

export default function HomePage() {
  const metadata = useItineraryStore((state) => state.metadata);
  const days = useItineraryStore((state) => state.days);
  const customCurrencies = useItineraryStore((state) => state.customCurrencies);
  const reorderDays = useItineraryStore((state) => state.reorderDays);
  const reorderActivities = useItineraryStore((state) => state.reorderActivities);
  const moveActivityToDay = useItineraryStore((state) => state.moveActivityToDay);
  const addDay = useItineraryStore((state) => state.addDay);
  const removeDay = useItineraryStore((state) => state.removeDay);
  const addActivity = useItineraryStore((state) => state.addActivity);
  const updateActivity = useItineraryStore((state) => state.updateActivity);
  const deleteActivity = useItineraryStore((state) => state.deleteActivity);
  const addCustomCurrency = useItineraryStore((state) => state.addCustomCurrency);
  const removeCustomCurrency = useItineraryStore((state) => state.removeCustomCurrency);
  const resetToDefault = useItineraryStore((state) => state.resetToDefault);
  const updateMetadata = useItineraryStore((state) => state.updateMetadata);

  const [activeDrag, setActiveDrag] = useState<ActiveDrag>(null);
  const [activeOverDayId, setActiveOverDayId] = useState<string | null>(null);
  const [activeDayId, setActiveDayId] = useState<string>(() => days[0]?.id ?? "");
  const [activityModal, setActivityModal] = useState<ActivityModalState | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState<ActivityItem | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const hashNotice = useHashItinerary();
  const dwell = useDayTabDwell(activeDayId, setActiveDayId);

  const moveCurrentDayId =
    days.find((day) => day.activities.some((activity) => activity.id === moveTarget?.id))?.id ??
    "";

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const tripTotals = useMemo(() => {
    const totals = selectTripTotals(days, customCurrencies);
    return Object.entries(totals)
      .filter(([, amount]) => amount > 0)
      .map(([currency, amount]) => ({ currency, amount }));
  }, [days, customCurrencies]);

  const dayTotalLabels = useMemo(() => {
    const labels: Record<string, string> = {};
    for (const day of days) {
      labels[day.id] = formatDayTotalsLabel(day, customCurrencies);
    }
    return labels;
  }, [days, customCurrencies]);

  const shareUrl = useMemo(
    () => (syncOpen ? generateShareableUrl({ metadata, days, customCurrencies }) : ""),
    [syncOpen, metadata, days, customCurrencies],
  );

  const announce = useCallback((message: string) => {
    setNotice(message);
  }, []);

  const closeActivityModal = useCallback(() => setActivityModal(null), []);
  const closeSyncModal = useCallback(() => setSyncOpen(false), []);
  const closeSettingsModal = useCallback(() => setSettingsOpen(false), []);
  const closeTripModal = useCallback(() => setTripModalOpen(false), []);

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as
      | { type?: string; dayId?: string }
      | undefined;
    if (!data) {
      return;
    }
    if (data.type === "activity") {
      const activity = days
        .flatMap((day) => day.activities)
        .find((item) => item.id === event.active.id);
      if (activity) {
        setActiveDrag({ kind: "activity", activity });
      }
    } else if (data.type === "day") {
      const day = days.find((item) => item.id === event.active.id);
      if (day) {
        setActiveDrag({ kind: "day", day });
      }
    } else if (data.type === "day-tab") {
      const day = days.find((item) => item.id === data.dayId);
      if (day) {
        setActiveDrag({ kind: "day", day });
      }
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    dwell.trackDragOver(event);
    const nextOverDayId = resolveOverDayId(event.over);
    setActiveOverDayId((current) => (current === nextOverDayId ? current : nextOverDayId));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    dwell.reset();
    const { active, over } = event;
    if (!over) {
      setActiveDrag(null);
      setActiveOverDayId(null);
      return;
    }
    const activeData = active.data.current as
      | { type?: string; dayId?: string }
      | undefined;
    const overData = over.data.current as
      | { type?: string; dayId?: string; sortable?: { index: number } }
      | undefined;

    if (activeData?.type === "activity") {
      const activityId = active.id as string;
      if (overData?.type === "activity") {
        const sourceDayId = activeData.dayId as string;
        const targetDayId = overData.dayId as string;
        if (sourceDayId === targetDayId) {
          reorderActivities(sourceDayId, activityId, over.id as string);
        } else {
          moveActivityToDay(activityId, targetDayId, overData.sortable?.index);
        }
      } else if (overData?.type === "day-body") {
        moveActivityToDay(activityId, overData.dayId as string);
      } else if (overData?.type === "day-tab") {
        moveActivityToDay(activityId, overData.dayId as string);
      } else if (overData?.type === "day") {
        moveActivityToDay(activityId, over.id as string);
      }
    } else if (activeData?.type === "day" || activeData?.type === "day-tab") {
      const sourceDayId =
        activeData.type === "day" ? (active.id as string) : (activeData.dayId as string);
      if (overData?.type === "day" || overData?.type === "day-tab") {
        const targetDayId =
          overData.type === "day" ? (over.id as string) : (overData.dayId as string);
        reorderDays(sourceDayId, targetDayId);
      }
    }
    setActiveDrag(null);
    setActiveOverDayId(null);
  };

  const handleDragCancel = () => {
    dwell.reset();
    setActiveOverDayId(null);
    setActiveDrag(null);
  };

  const openAddActivity = (dayId: string) => {
    setActivityModal({ mode: "add", dayId });
  };

  const openEditActivity = (activity: ActivityItem) => {
    const day = days.find((item) =>
      item.activities.some((candidate) => candidate.id === activity.id),
    );
    setActivityModal({
      mode: "edit",
      dayId: day?.id ?? days[0]?.id ?? "",
      activity,
    });
  };

  const handleSaveActivity = (draft: ActivityDraft) => {
    if (!activityModal) {
      return;
    }
    if (activityModal.mode === "add") {
      addActivity(activityModal.dayId, draft);
    } else if (activityModal.activity) {
      updateActivity(activityModal.activity.id, draft);
    }
    setActivityModal(null);
  };

  const handleRemoveDay = (day: DayPlan) => {
    setConfirmTarget({ kind: "remove-day", day });
  };

  const handleDeleteActivity = (activity: ActivityItem) => {
    setConfirmTarget({ kind: "delete-activity", activity });
  };

  return (
    <>
      <ClientDndBoundary
        skeleton={
          <TripBoardSkeleton
            metadata={metadata}
            days={days}
            activeDayId={activeDayId}
            tripTotals={tripTotals}
            dayTotalLabels={dayTotalLabels}
            customCurrencies={customCurrencies}
            onAddDay={addDay}
            onSyncShare={() => setSyncOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onEditMetadata={() => setTripModalOpen(true)}
          />
        }
      >
        <DndContext
          id="sky-itinerary-dnd"
          sensors={sensors}
          collisionDetection={customCollisionStrategy}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
        <TripBoard
          metadata={metadata}
          days={days}
          activeDayId={activeDayId}
          activeDragType={activeDrag?.kind ?? null}
          activeOverDayId={activeOverDayId}
          onSelectDay={setActiveDayId}
          onAddDay={addDay}
          onSyncShare={() => setSyncOpen(true)}
          onAddActivity={openAddActivity}
          onEditActivity={openEditActivity}
          onDeleteActivity={handleDeleteActivity}
          onRemoveDay={handleRemoveDay}
          onMoveToDay={setMoveTarget}
          tripTotals={tripTotals}
          dayTotalLabels={dayTotalLabels}
          customCurrencies={customCurrencies}
          onOpenSettings={() => setSettingsOpen(true)}
          onEditMetadata={() => setTripModalOpen(true)}
        />
        <DragOverlay adjustScale={false} dropAnimation={{ duration: 180, easing: "cubic-bezier(0.18, 0.67, 0.6, 1.22)" }}>
          {activeDrag?.kind === "activity" ? (
            <div className="w-[316px] max-w-[calc(100vw-2.5rem)] pointer-events-none select-none shadow-2xl">
              <ActivityCard activity={activeDrag.activity} isOverlay />
            </div>
          ) : activeDrag?.kind === "day" ? (
            <div className="w-[340px] pointer-events-none select-none rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xl ring-2 ring-sky-500/80">
              <p className="text-sm font-semibold text-slate-900">
                Day {activeDrag.day.dayNumber}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {formatDayDate(activeDrag.day.date)} · {activeDrag.day.activities.length} activities
              </p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      </ClientDndBoundary>

      {activityModal ? (
        <ActivityModal
          mode={activityModal.mode}
          dayNumber={days.find((day) => day.id === activityModal.dayId)?.dayNumber ?? 1}
          customCurrencies={customCurrencies}
          initialDraft={
            activityModal.mode === "edit" && activityModal.activity
              ? toActivityDraft(activityModal.activity)
              : DEFAULT_ADD_DRAFT
          }
          onSave={handleSaveActivity}
          onClose={closeActivityModal}
        />
      ) : null}

      {syncOpen ? (
        <SyncModal shareUrl={shareUrl} onClose={closeSyncModal} onAnnounce={announce} />
      ) : null}

      {settingsOpen ? (
        <SettingsModal
          customCurrencies={customCurrencies}
          onAddCurrency={addCustomCurrency}
          onRemoveCurrency={removeCustomCurrency}
          onResetToDefault={() => {
            resetToDefault();
            setActiveDayId(useItineraryStore.getState().days[0]?.id ?? "");
            setSettingsOpen(false);
            announce("Trip reset to the sample itinerary.");
          }}
          onClose={closeSettingsModal}
          onAnnounce={announce}
        />
      ) : null}

      {tripModalOpen ? (
        <EditTripModal
          metadata={metadata}
          onSave={updateMetadata}
          onClose={closeTripModal}
          onAnnounce={announce}
        />
      ) : null}

      {moveTarget ? (
        <MoveToDayDialog
          activity={moveTarget}
          days={days}
          currentDayId={moveCurrentDayId}
          dayTotalLabels={dayTotalLabels}
          onMove={(dayId) => {
            moveActivityToDay(moveTarget.id, dayId);
            const dayNumber = days.find((day) => day.id === dayId)?.dayNumber ?? 1;
            announce(`Moved to Day ${dayNumber}`);
            setMoveTarget(null);
          }}
          onClose={() => setMoveTarget(null)}
        />
      ) : null}

      {confirmTarget?.kind === "remove-day" ? (
        <ConfirmDialog
          title={`Remove Day ${confirmTarget.day.dayNumber}?`}
          message="This removes the day and every activity in it. This cannot be undone."
          confirmLabel="Remove Day"
          confirmLoadingLabel="Removing…"
          cancelLabel="Cancel"
          onConfirm={() => {
            removeDay(confirmTarget.day.id);
            const remainingDays = useItineraryStore.getState().days;
            setActiveDayId((current) =>
              remainingDays.some((day) => day.id === current)
                ? current
                : remainingDays[0]?.id ?? "",
            );
            setConfirmTarget(null);
          }}
          onCancel={() => setConfirmTarget(null)}
        />
      ) : null}

      {confirmTarget?.kind === "delete-activity" ? (
        <ConfirmDialog
          title="Delete this activity?"
          message={`“${confirmTarget.activity.title}” will be removed from the itinerary.`}
          confirmLabel="Delete Activity"
          confirmLoadingLabel="Deleting…"
          cancelLabel="Cancel"
          onConfirm={() => {
            deleteActivity(confirmTarget.activity.id);
            setConfirmTarget(null);
          }}
          onCancel={() => setConfirmTarget(null)}
        />
      ) : null}

      {notice || hashNotice ? (
        <p
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl bg-slate-900/90 px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200 motion-reduce:animate-none"
        >
          {notice ?? hashNotice}
        </p>
      ) : null}
    </>
  );
}