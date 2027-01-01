"use client";

import { Undo2 } from "lucide-react";
import { useState, useTransition } from "react";

import { undoReview } from "@/app/app/(shell)/approvals/actions";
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

type UndoReviewButtonProps = {
  id: string;
  status: "approved" | "rejected";
  /** Who can correct the expense afterwards: "you" or the crew member. */
  editor: string;
};

export function UndoReviewButton({
  id,
  status,
  editor,
}: UndoReviewButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const label = status === "approved" ? "Undo approval" : "Undo rejection";

  function onConfirm() {
    startTransition(async () => {
      const result = await undoReview(id);
      setError(result?.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="outline"
            className="h-12 text-base"
            disabled={isPending}
          >
            <Undo2 aria-hidden="true" />
            {isPending ? "Undoing…" : label}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{label}?</AlertDialogTitle>
            <AlertDialogDescription>
              The expense goes back to Pending, so {editor} can correct or
              delete it. It then needs your decision again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="h-11" onClick={onConfirm}>
              {label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <FieldError>{error}</FieldError>
    </div>
  );
}
