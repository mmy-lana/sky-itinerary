import { cn, formatMoney } from "@/lib/utils";
import type { CurrencyDefinition } from "@/types/itinerary";

export interface MoneyTextProps {
  amount?: number;
  currency: string;
  customCurrencies?: CurrencyDefinition[];
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
} as const;

export function MoneyText({
  amount,
  currency,
  customCurrencies,
  className,
  size = "sm",
}: MoneyTextProps) {
  if (amount === undefined) {
    return (
      <span className={cn("tabular-nums text-slate-400", sizeClasses[size], className)}>
        —
      </span>
    );
  }
  return (
    <span className={cn("tabular-nums text-slate-900", sizeClasses[size], className)}>
      {formatMoney(amount, currency, customCurrencies)}
    </span>
  );
}