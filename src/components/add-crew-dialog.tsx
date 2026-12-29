import { Plus } from "lucide-react";

import { CrewForm } from "@/components/crew-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AddCrewDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="h-11 px-4">
          <Plus aria-hidden="true" />
          Add crew member
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a crew member</DialogTitle>
          <DialogDescription>
            No email is sent. Give them the email and password yourself.
          </DialogDescription>
        </DialogHeader>
        <CrewForm />
      </DialogContent>
    </Dialog>
  );
}
