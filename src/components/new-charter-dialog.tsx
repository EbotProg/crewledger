import { Plus } from "lucide-react";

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

export function NewCharterDialog({ baseCurrency }: { baseCurrency: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="h-11 px-4">
          <Plus aria-hidden="true" />
          New charter
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New charter</DialogTitle>
          <DialogDescription>
            The crew can log expenses to it as soon as you create it.
          </DialogDescription>
        </DialogHeader>
        <CharterForm baseCurrency={baseCurrency} />
      </DialogContent>
    </Dialog>
  );
}
