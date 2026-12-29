"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteTopUp } from "@/app/app/(shell)/charters/actions";
import {
  AlertDialog,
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

type DeleteTopUpButtonProps = {
  charterId: string;
  id: string;
  /** What is being deleted, e.g. "€10,000.00, Jan 17, 2027". */
  summary: string;
};

export function DeleteTopUpButton({
  charterId,
  id,
  summary,
}: DeleteTopUpButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function onDelete() {
    startTransition(async () => {
      const result = await deleteTopUp(charterId, id);
      setError(result?.error);
    });
  }

  return (
    <AlertDialog onOpenChange={() => setError(undefined)}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          className="size-11"
          aria-label={`Delete top-up: ${summary}`}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this top-up?</AlertDialogTitle>
          <AlertDialogDescription>
            {summary}. It is taken off the charter&apos;s total. This can&apos;t
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <FieldError>{error}</FieldError>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11" disabled={isPending}>
            Cancel
          </AlertDialogCancel>
          <Button
            variant="destructive"
            className="h-11"
            disabled={isPending}
            onClick={onDelete}
          >
            {isPending ? "Deleting…" : "Delete top-up"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
