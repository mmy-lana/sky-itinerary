import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface StatPillProps {
  label: string;
  value: ReactNode;
  className?: string;
}

export function StatPill({ label, value, className }: StatPillProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-0.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-sm",
        className,
      )}
    >
      <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <span className="text-sm font-semibold tabular-nums text-slate-900">{value}</span>
    </div>
  );
}