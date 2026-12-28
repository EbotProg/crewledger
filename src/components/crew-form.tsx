"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { addCrewMember } from "@/app/app/(shell)/crew/actions";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEPARTMENT_LABELS } from "@/lib/expense-options";
import { crewSchema, type CrewValues } from "@/lib/validation";

export function CrewForm() {
  const [addedEmail, setAddedEmail] = useState<string>();
  const { control, formState, handleSubmit, reset, setError } =
    useForm<CrewValues>({
      resolver: zodResolver(crewSchema),
      defaultValues: { name: "", email: "", password: "" },
    });

  const onSubmit = handleSubmit(async (values) => {
    setAddedEmail(undefined);
    const result = await addCrewMember(values);
    if (result?.error) {
      setError("root", { message: result.error });
      return;
    }
    setAddedEmail(values.email);
    reset();
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          control={control}
          name="name"
          label="Name"
          autoComplete="off"
        />
        <TextField
          control={control}
          name="email"
          label="Email"
          type="email"
          autoComplete="off"
        />
        {/* Shown as typed: the captain has to pass it on. */}
        <TextField
          control={control}
          name="password"
          label="Temporary password"
          autoComplete="off"
        />
        <Controller
          control={control}
          name="department"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="department">Department</FieldLabel>
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <SelectTrigger
                  id="department"
                  ref={field.ref}
                  aria-invalid={fieldState.invalid}
                  className="w-full data-[size=default]:h-11"
                >
                  <SelectValue placeholder="Choose a department" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(DEPARTMENT_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <FieldError errors={[formState.errors.root]} />
        <Button type="submit" className="h-11" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Adding…" : "Add crew member"}
        </Button>
        <p role="status" className="text-sm empty:hidden">
          {addedEmail && `Added. They can now log in with ${addedEmail}.`}
        </p>
      </FieldGroup>
    </form>
  );
}
