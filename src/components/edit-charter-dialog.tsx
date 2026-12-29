"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";

import { CharterForm } from "@/components/charter-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { CharterValues } from "@/lib/validation";

type EditCharterDialogProps = {
  id: string;
  values: CharterValues;
  baseCurrency: string;
};

export function EditCharterDialog({
  id,
  values,
  baseCurrency,
}: EditCharterDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11 px-4">
          <Pencil aria-hidden="true" />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit charter</DialogTitle>
          <DialogDescription>
            Expenses already logged stay as they are.
          </DialogDescription>
        </DialogHeader>
        <CharterForm
          baseCurrency={baseCurrency}
          editing={{ id, values }}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
