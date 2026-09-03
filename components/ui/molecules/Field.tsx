"use client";

import { useId } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/atoms/Label";

export interface FieldRenderProps {
  errorId: string | undefined;
  hintId: string | undefined;
  describedBy: string | undefined;
}

export interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: (renderProps: FieldRenderProps) => ReactNode;
  className?: string;
}

export function Field({ id, label, hint, error, children, className }: FieldProps) {
  const errorId = useId();
  const hintId = useId();
  const hasError = Boolean(error);

  const describedBy = [hasError ? errorId : undefined, !hasError && hint ? hintId : undefined]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({
        errorId: hasError ? errorId : undefined,
        hintId: hint ? hintId : undefined,
        describedBy: describedBy || undefined,
      })}
      {hint && !hasError ? (
        <p id={hintId} className="text-xs text-slate-400">
          {hint}
        </p>
      ) : null}
      {hasError ? (
        <p id={errorId} className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}