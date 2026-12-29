"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { addTopUp } from "@/app/app/(shell)/charters/actions";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { topUpSchema, type TopUpValues } from "@/lib/validation";

type TopUpProps = { charterId: string; baseCurrency: string };

export function AddTopUpDialog(props: TopUpProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11 px-4">
          <Plus aria-hidden="true" />
          Add top-up
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a top-up</DialogTitle>
          <DialogDescription>
            Extra APA from the guests. It is added to the total; the original
            budget stays the same.
          </DialogDescription>
        </DialogHeader>
        <TopUpForm {...props} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function TopUpForm({
  charterId,
  baseCurrency,
  onSaved,
}: TopUpProps & { onSaved: () => void }) {
  const { control, formState, handleSubmit, setError } = useForm<TopUpValues>({
    resolver: zodResolver(topUpSchema),
    defaultValues: {
      amount: "",
      receivedOn: format(new Date(), "yyyy-MM-dd"),
      note: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await addTopUp(charterId, values);
    if (result?.error) {
      setError("root", { message: result.error });
      return;
    }
    onSaved();
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          control={control}
          name="amount"
          label={`Amount (${baseCurrency})`}
          inputMode="decimal"
          placeholder="10000"
        />
        <TextField
          control={control}
          name="receivedOn"
          label="Date received"
          type="date"
        />
        <TextField
          control={control}
          name="note"
          label="Note (optional)"
          placeholder="3 extra days"
        />
        <FieldError errors={[formState.errors.root]} />
        <Button type="submit" className="h-11" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Adding…" : "Add top-up"}
        </Button>
      </FieldGroup>
    </form>
  );
}
