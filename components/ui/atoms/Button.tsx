import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/atoms/Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export const buttonVariantClasses: Record<ButtonVariant, string> = {
  primary: "bg-jade-600 text-white hover:bg-jade-700 active:bg-jade-800",
  secondary: "bg-jade-100 text-jade-700 hover:bg-jade-200 active:bg-jade-300",
  ghost: "text-ink-600 hover:bg-ink-100 hover:text-ink-900 active:bg-ink-200",
  destructive:
    "border border-brick-200 text-brick-600 hover:bg-brick-50 active:bg-brick-100",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-11 px-3 text-sm lg:h-9",
  md: "h-11 px-4 text-sm lg:h-10",
  lg: "h-12 px-5 text-base lg:h-11",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingLabel?: string;
  leadingIcon?: LucideIcon;
  trailingIcon?: LucideIcon;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    isLoading = false,
    loadingLabel = "Saving…",
    leadingIcon: LeadingIcon,
    trailingIcon: TrailingIcon,
    className,
    children,
    disabled,
    type = "button",
    ...props
  },
  ref,
) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex min-w-0 items-center justify-center gap-2 rounded-xl font-medium text-ink-900",
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-50",
        "disabled:pointer-events-none disabled:opacity-60",
        buttonVariantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <>
          <Spinner />
          <span aria-live="polite">{loadingLabel}</span>
        </>
      ) : (
        <>
          {LeadingIcon ? <LeadingIcon aria-hidden="true" className="h-4 w-4 shrink-0" /> : null}
          {children}
          {TrailingIcon ? <TrailingIcon aria-hidden="true" className="h-4 w-4 shrink-0" /> : null}
        </>
      )}
    </button>
  );
});