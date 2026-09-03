import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SpinnerProps {
  className?: string;
}

export function Spinner({ className }: SpinnerProps) {
  return (
    <Loader2
      aria-hidden="true"
      className={cn("h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none", className)}
    />
  );
}