"use client";

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { removeCrewMember } from "@/app/app/(shell)/crew/actions";
import { CrewForm } from "@/components/crew-form";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FieldError } from "@/components/ui/field";
import type { CrewPerson } from "@/lib/crew";

/** The "…" menu on a crew row, with the dialogs it opens. */
export function CrewActions({ person }: { person: CrewPerson }) {
  const [open, setOpen] = useState<"edit" | "remove">();
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const close = () => setOpen(undefined);

  function onRemove() {
    startTransition(async () => {
      const result = await removeCrewMember(person.id);
      setError(result?.error);
      if (!result?.error) close();
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="size-11"
            aria-label={`Actions for ${person.name}`}
          >
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="min-h-11"
            onSelect={() => setOpen("edit")}
          >
            <Pencil aria-hidden="true" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11"
            variant="destructive"
            onSelect={() => {
              setError(undefined);
              setOpen("remove");
            }}
          >
            <Trash2 aria-hidden="true" />
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "edit"} onOpenChange={(next) => !next && close()}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit {person.name}</DialogTitle>
            <DialogDescription>
              They aren&apos;t told about changes. A new password logs them out
              everywhere.
            </DialogDescription>
          </DialogHeader>
          <CrewForm person={person} onSaved={close} />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={open === "remove"}
        onOpenChange={(next) => !next && close()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {person.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They are logged out and can&apos;t log in any more. Expenses they
              logged stay in your accounts under their name.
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
              onClick={onRemove}
            >
              {isPending ? "Removing…" : "Remove from crew"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
