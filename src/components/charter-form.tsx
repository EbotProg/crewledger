"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { createCharter } from "@/app/app/(shell)/charters/actions";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { charterSchema, type CharterValues } from "@/lib/validation";

export function CharterForm({ baseCurrency }: { baseCurrency: string }) {
  const { control, formState, handleSubmit, setError } = useForm<CharterValues>(
    {
      resolver: zodResolver(charterSchema),
      defaultValues: { name: "", startDate: "", endDate: "", budget: "" },
    },
  );

  const onSubmit = handleSubmit(async (values) => {
    const result = await createCharter(values);
    if (result?.error) setError("root", { message: result.error });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          control={control}
          name="name"
          label="Charter name"
          placeholder="Smith family"
        />
        <TextField
          control={control}
          name="startDate"
          label="First day"
          type="date"
        />
        <TextField
          control={control}
          name="endDate"
          label="Last day"
          type="date"
        />
        <TextField
          control={control}
          name="budget"
          label={`APA budget (${baseCurrency})`}
          inputMode="decimal"
          placeholder="40000"
        />
        <FieldError errors={[formState.errors.root]} />
        <Button type="submit" className="h-11" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Creating charter…" : "Create charter"}
        </Button>
      </FieldGroup>
    </form>
  );
}
