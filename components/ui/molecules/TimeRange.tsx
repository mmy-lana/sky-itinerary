import { Clock } from "lucide-react";
import { cn, formatDurationLabel, formatTimeLabel } from "@/lib/utils";

export interface TimeRangeProps {
  startTime: string;
  endTime: string;
  showDuration?: boolean;
  className?: string;
}

export function TimeRange({
  startTime,
  endTime,
  showDuration = false,
  className,
}: TimeRangeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs tabular-nums text-slate-400",
        className,
      )}
    >
      <Clock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0 truncate">
        {formatTimeLabel(startTime)} – {formatTimeLabel(endTime)}
        {showDuration ? ` · ${formatDurationLabel(startTime, endTime)}` : ""}
      </span>
    </span>
  );
}