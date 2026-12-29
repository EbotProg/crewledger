"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteExpense } from "@/app/app/expenses/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

type DeleteExpenseButtonProps = {
  id: string;
  /** What is being deleted, e.g. "Marché Forville, €612.40". */
  summary: string;
};

export function DeleteExpenseButton({ id, summary }: DeleteExpenseButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function onConfirm() {
    startTransition(async () => {
      const result = await deleteExpense(id);
      setError(result?.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="destructive"
            className="h-12 text-base"
            disabled={isPending}
          >
            <Trash2 aria-hidden="true" />
            {isPending ? "Deleting…" : "Delete"}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
            <AlertDialogDescription>
              {summary}. The receipt photo is deleted too. This can&apos;t be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="h-11"
              onClick={onConfirm}
            >
              Delete expense
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <FieldError>{error}</FieldError>
    </div>
  );
}
