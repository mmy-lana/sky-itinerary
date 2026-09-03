"use client";

import { CalendarDays, MapPin, Plus, Settings, Share2 } from "lucide-react";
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
  className,
}: HeaderProps) {
  const lastDate = dayCount > 1 ? shiftISODate(metadata.startDate, dayCount - 1) : null;
  const dateRange = lastDate
    ? `${formatDayDate(metadata.startDate)} – ${formatDayDate(lastDate)}`
    : formatDayDate(metadata.startDate);

  return (
    <header className={cn("glass-header", className)}>
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
        <div className="flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-slate-900 sm:text-xl">
              {metadata.title}
            </h1>
            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-slate-500 sm:text-sm">
              <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{metadata.destination}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="shrink-0 tabular-nums">{dateRange}</span>
            </p>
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
        <div className="scrollbar-hidden -mx-4 flex gap-2 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0 lg:pb-4">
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