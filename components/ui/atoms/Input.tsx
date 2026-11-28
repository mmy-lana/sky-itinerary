import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, type = "text", ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-ink-200 bg-white px-3.5 text-sm text-ink-900 shadow-sm placeholder:text-ink-400",
        "transition-colors focus:border-jade-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-50",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
});