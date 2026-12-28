"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";

import {
  approveExpense,
  rejectExpense,
} from "@/app/app/(shell)/approvals/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { rejectionSchema, type RejectionValues } from "@/lib/validation";

type ReviewButtonsProps = {
  id: string;
  /** Sent along so an amount edited in the meantime is not approved unseen. */
  amountBaseMinor: number;
};

export function ReviewButtons({ id, amountBaseMinor }: ReviewButtonsProps) {
  const target = { id, seenAmount: amountBaseMinor };
  const [isOpen, setIsOpen] = useState(false);
  const [isApproving, startApproving] = useTransition();
  const [approveError, setApproveError] = useState<string>();
  const { formState, handleSubmit, register, setError } =
    useForm<RejectionValues>({
      resolver: zodResolver(rejectionSchema),
      defaultValues: { reason: "" },
    });
  const { errors, isSubmitting } = formState;

  function onApprove() {
    startApproving(async () => {
      const result = await approveExpense(target);
      setApproveError(result?.error);
    });
  }

  const onReject = handleSubmit(async ({ reason }) => {
    const result = await rejectExpense(target, reason);
    if (result?.error) setError("root", { message: result.error });
    else setIsOpen(false);
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3">
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="h-11" disabled={isApproving}>
              Reject
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form
              method="post"
              onSubmit={onReject}
              noValidate
              className="flex flex-col gap-4"
            >
              <DialogHeader>
                <DialogTitle>Reject this expense?</DialogTitle>
                <DialogDescription>
                  The crew member will see your reason.
                </DialogDescription>
              </DialogHeader>
              <Field data-invalid={!!errors.reason}>
                <FieldLabel htmlFor={`reason-${id}`}>Reason</FieldLabel>
                <Textarea
                  {...register("reason")}
                  id={`reason-${id}`}
                  rows={3}
                  aria-invalid={!!errors.reason}
                />
                <FieldError errors={[errors.reason ?? errors.root]} />
              </Field>
              <Button
                type="submit"
                variant="destructive"
                className="h-11"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Rejecting…" : "Reject expense"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
        <Button
          className="h-11 bg-teal text-teal-foreground hover:bg-teal/90"
          disabled={isApproving}
          onClick={onApprove}
        >
          {isApproving ? "Approving…" : "Approve"}
        </Button>
      </div>
      <FieldError>{approveError}</FieldError>
    </div>
  );
}
