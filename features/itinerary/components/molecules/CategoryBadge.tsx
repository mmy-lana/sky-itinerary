import { Badge } from "@/components/ui/atoms/Badge";
import { CATEGORY_META } from "@/lib/constants";
import type { ActivityCategory } from "@/types/itinerary";

export interface CategoryBadgeProps {
  category: ActivityCategory;
}

export function CategoryBadge({ category }: CategoryBadgeProps) {
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  return (
    <Badge className={meta.badgeClasses}>
      <Icon aria-hidden="true" className="h-3 w-3" />
      {meta.label}
    </Badge>
  );
}