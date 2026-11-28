"use client";

import { CalendarDays, MapPin, Pencil, Plus, Settings, Share2 } from "lucide-react";
import { cn, formatDayDate, formatMoney, shiftISODate } from "@/lib/utils";
import type { CurrencyDefinition, TripMetadata } from "@/types/itinerary";
import { Button } from "@/components/ui/atoms/Button";
import { IconButton } from "@/components/ui/atoms/IconButton";
import { StatPill } from "@/components/ui/molecules/StatPill";

export interface TripTotalStat {
  currency: string;
  amount: number;
}

export interface HeaderProps {
  metadata: TripMetadata;
  tripTotals: TripTotalStat[];
  dayCount: number;
  activityCount: number;
  customCurrencies: CurrencyDefinition[];
  onAddDay: () => void;
  onSyncShare: () => void;
  onOpenSettings?: () => void;
  onEditMetadata?: () => void;
  className?: string;
}

export function Header({
  metadata,
  tripTotals,
  dayCount,
  activityCount,
  customCurrencies,
  onAddDay,
  onSyncShare,
  onOpenSettings,
  onEditMetadata,
  className,
}: HeaderProps) {
  const lastDate = dayCount > 1 ? shiftISODate(metadata.startDate, dayCount - 1) : null;
  const dateRange = lastDate
    ? `${formatDayDate(metadata.startDate)} – ${formatDayDate(lastDate)}`
    : formatDayDate(metadata.startDate);
  const isTitleBlank = metadata.title.trim().length === 0;

  return (
    <header className={cn("glass-header", className)}>
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
        <div className="flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            {onEditMetadata ? (
              <h1 className="text-lg font-semibold text-ink-900 sm:text-xl">
                <button
                  type="button"
                  onClick={onEditMetadata}
                  className="group/title -mx-1 inline-flex max-w-full min-w-0 flex-col rounded-lg px-1 py-0.5 text-left transition-colors hover:bg-ink-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-50"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className={cn("truncate", isTitleBlank && "text-ink-400")}>
                      {isTitleBlank ? "Where do you want to go?" : metadata.title}
                    </span>
                    <Pencil
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-ink-400 transition-colors group-hover/title:text-jade-600"
                    />
                    <span className="sr-only"> — edit trip details</span>
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-normal text-ink-500 sm:text-sm">
                    <span className="inline-flex min-w-0 max-w-[180px] sm:max-w-none items-center gap-1">
                      <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{metadata.destination}</span>
                    </span>
                    <span aria-hidden="true" className="text-ink-400">
                      ·
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                      <span className="tabular-nums">{dateRange}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center rounded-full border border-brass-200 bg-brass-50 px-2 py-0.5 text-[11px] font-medium text-brass-700">
                      Sample data
                    </span>
                  </span>
                </button>
              </h1>
            ) : (
              <>
                <h1 className="truncate text-lg font-semibold text-ink-900 sm:text-xl">
                  {metadata.title}
                </h1>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-500 sm:text-sm">
                  <span className="inline-flex min-w-0 max-w-[180px] sm:max-w-none items-center gap-1">
                    <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{metadata.destination}</span>
                  </span>
                  <span aria-hidden="true" className="text-ink-400">
                    ·
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1">
                    <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">{dateRange}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center rounded-full border border-brass-200 bg-brass-50 px-2 py-0.5 text-[11px] font-medium text-brass-700">
                    Sample data
                  </span>
                </p>
              </>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="md"
              className="hidden lg:inline-flex"
              leadingIcon={Plus}
              onClick={onAddDay}
            >
              Add Day
            </Button>
            <Button
              size="md"
              variant="secondary"
              className="hidden lg:inline-flex"
              leadingIcon={Share2}
              onClick={onSyncShare}
            >
              Sync &amp; Share
            </Button>
            {onOpenSettings ? (
              <Button
                size="md"
                variant="secondary"
                className="hidden lg:inline-flex"
                leadingIcon={Settings}
                onClick={onOpenSettings}
              >
                Settings
              </Button>
            ) : null}
            <IconButton
              ariaLabel="Add Day"
              icon={Plus}
              onClick={onAddDay}
              className="lg:hidden"
            />
            <IconButton
              ariaLabel="Sync and share trip"
              icon={Share2}
              onClick={onSyncShare}
              className="lg:hidden"
            />
            {onOpenSettings ? (
              <IconButton
                ariaLabel="Open settings"
                icon={Settings}
                onClick={onOpenSettings}
                className="lg:hidden"
              />
            ) : null}
          </div>
        </div>
        <div
          role="group"
          aria-label="Trip totals"
          tabIndex={0}
          className="scrollbar-hidden -mx-4 flex gap-2 overflow-x-auto px-4 pb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-50 sm:mx-0 sm:px-0 lg:pb-4"
        >
          {tripTotals.length > 0
            ? tripTotals.map(({ currency, amount }) => (
                <StatPill
                  key={currency}
                  label={currency}
                  value={formatMoney(amount, currency, customCurrencies)}
                />
              ))
            : null}
          <StatPill label="Days" value={dayCount} />
          <StatPill label="Activities" value={activityCount} />
        </div>
      </div>
    </header>
  );
}