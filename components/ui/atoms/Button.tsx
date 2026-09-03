import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/atoms/Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

export const buttonVariantClasses: Record<ButtonVariant, string> = {
  primary: "bg-sky-600 text-white hover:bg-sky-700 active:bg-sky-800",
  secondary: "bg-sky-100 text-sky-700 hover:bg-sky-200 active:bg-sky-300",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200",
  destructive:
    "border border-red-200 text-red-600 hover:bg-red-50 active:bg-red-100",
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
        "inline-flex min-w-0 items-center justify-center gap-2 rounded-xl font-medium text-slate-900",
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50",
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