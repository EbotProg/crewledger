"use client";

import { useState, useTransition } from "react";

import { deleteExpense } from "@/app/app/expenses/actions";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

export function DeleteExpenseButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function onClick() {
    if (!window.confirm("Delete this expense and its receipt photo?")) return;
    startTransition(async () => {
      const result = await deleteExpense(id);
      setError(result?.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="destructive"
        className="h-11 px-4"
        disabled={isPending}
        onClick={onClick}
      >
        {isPending ? "Deleting…" : "Delete expense"}
      </Button>
      <FieldError>{error}</FieldError>
    </div>
  );
}
