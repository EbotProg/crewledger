"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { STATUS_LABELS } from "@/lib/expense-options";
import type { ExpenseFilters as Filters } from "@/lib/expenses";
import { cn } from "@/lib/utils";

const ALL = "all";
const statusOptions = [[ALL, "All"], ...Object.entries(STATUS_LABELS)];

type Option = { value: string; label: string };
type ExpenseFiltersProps = {
  filters: Filters;
  months: Option[];
  charters: Option[];
};

export function ExpenseFilters({
  filters,
  months,
  charters,
}: ExpenseFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Shows the choice at once, while the list is still loading.
  const [shown, setShown] = useOptimistic<Record<string, string | undefined>>(
    filters,
  );

  function setFilter(name: keyof Filters, value: string) {
    const next = { ...shown, [name]: value === ALL ? undefined : value };
    const query = new URLSearchParams();
    for (const [key, chosen] of Object.entries(next)) {
      if (chosen) query.set(key, chosen);
    }
    startTransition(() => {
      setShown(next);
      router.replace(query.size ? `/app/expenses?${query}` : "/app/expenses", {
        scroll: false,
      });
    });
  }

  function filterSelect(
    name: "month" | "charter",
    label: string,
    allLabel: string,
    options: Option[],
  ) {
    return (
      <div className="min-w-0 space-y-1.5">
        <p
          id={`${name}-label`}
          className="text-xs font-medium text-muted-foreground"
        >
          {label}
        </p>
        <Select
          value={shown[name] ?? ALL}
          onValueChange={(value) => setFilter(name, value)}
        >
          <SelectTrigger
            aria-labelledby={`${name}-label`}
            className="w-full data-[size=default]:h-11"
          >
            <SelectValue placeholder="Unknown" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{allLabel}</SelectItem>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div
      aria-busy={isPending}
      className="mt-5 grid gap-3 rounded-2xl border bg-card p-4 md:grid-cols-[12rem_minmax(0,1fr)_16rem] md:items-end"
    >
      {filterSelect("month", "Month", "All months", months)}

      <div className="space-y-1.5">
        <p
          id="status-label"
          className="text-xs font-medium text-muted-foreground"
        >
          Status
        </p>
        <div
          role="group"
          aria-labelledby="status-label"
          className="grid h-11 grid-cols-4 gap-1 rounded-lg bg-sand p-1"
        >
          {statusOptions.map(([value, label]) => {
            const active = (shown.status ?? ALL) === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter("status", value)}
                className={cn(
                  "cursor-pointer rounded-md text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {filterSelect("charter", "Charter", "All charters", charters)}
    </div>
  );
}
