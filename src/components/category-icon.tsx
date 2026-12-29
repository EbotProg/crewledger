import {
  Anchor,
  Fuel,
  Gift,
  Receipt,
  ShoppingBasket,
  Users,
  WashingMachine,
  Waves,
  Wine,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { CATEGORY_LABELS, type ExpenseCategory } from "@/lib/expense-options";
import { cn } from "@/lib/utils";

const icons: Record<ExpenseCategory, LucideIcon> = {
  food_provisions: ShoppingBasket,
  beverages: Wine,
  guest_supplies: Gift,
  laundry_cleaning: WashingMachine,
  fuel: Fuel,
  port_marina: Anchor,
  activities: Waves,
  maintenance_parts: Wrench,
  crew: Users,
  other: Receipt,
};

type CategoryIconProps = { category: ExpenseCategory; className?: string };

export function CategoryIcon({ category, className }: CategoryIconProps) {
  const Icon = icons[category];
  return (
    <span
      title={CATEGORY_LABELS[category]}
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full bg-sand text-foreground",
        className,
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}
