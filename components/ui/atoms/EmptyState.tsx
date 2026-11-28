import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  size?: "sm" | "full";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  size = "sm",
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-white/60 text-center",
        size === "full" ? "px-6 py-12 sm:px-10" : "px-4 py-8",
      )}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-jade-100 text-jade-600">
        <Icon aria-hidden="true" className="h-6 w-6" />
      </span>
      <h3 className="mt-3 text-balance text-sm font-semibold text-ink-900">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-pretty text-sm text-ink-600">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}