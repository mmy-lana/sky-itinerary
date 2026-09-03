import { forwardRef } from "react";
import type { ButtonHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariantClasses, type ButtonVariant } from "@/components/ui/atoms/Button";

export type IconButtonSize = "sm" | "md" | "lg";

const iconSizeClasses: Record<IconButtonSize, string> = {
  sm: "h-11 w-11 lg:h-8 lg:w-8",
  md: "h-11 w-11 lg:h-9 lg:w-9",
  lg: "h-12 w-12 lg:h-10 lg:w-10",
};

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ariaLabel: string;
  icon: LucideIcon;
  variant?: ButtonVariant;
  size?: IconButtonSize;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    ariaLabel,
    icon: Icon,
    variant = "ghost",
    size = "md",
    className,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50",
        "disabled:pointer-events-none disabled:opacity-60",
        buttonVariantClasses[variant],
        iconSizeClasses[size],
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
    </button>
  );
});