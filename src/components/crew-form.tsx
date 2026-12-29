"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import {
  addCrewMember,
  updateCrewMember,
} from "@/app/app/(shell)/crew/actions";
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
import type { CrewPerson } from "@/lib/crew";
import { crewEditSchema, crewSchema, type CrewValues } from "@/lib/validation";

type CrewFormProps = {
  /** Set when editing; without it the form adds someone. */
  person?: CrewPerson;
  onSaved?: () => void;
};

export function CrewForm({ person, onSaved }: CrewFormProps) {
  const [addedEmail, setAddedEmail] = useState<string>();
  const { control, formState, handleSubmit, reset, setError } =
    useForm<CrewValues>({
      resolver: zodResolver(person ? crewEditSchema : crewSchema),
      defaultValues: {
        name: person?.name ?? "",
        email: person?.email ?? "",
        password: "",
        department: person?.department,
      },
    });

  const onSubmit = handleSubmit(async (values) => {
    setAddedEmail(undefined);
    const result = person
      ? await updateCrewMember(person.id, values)
      : await addCrewMember(values);
    if (result?.error) {
      setError("root", { message: result.error });
      return;
    }
    if (!person) {
      setAddedEmail(values.email);
      reset();
    }
    onSaved?.();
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
          label={
            person ? "New password (empty keeps the current one)" : "Temporary password"
          }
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
          {person
            ? formState.isSubmitting
              ? "Saving…"
              : "Save changes"
            : formState.isSubmitting
              ? "Adding…"
              : "Add crew member"}
        </Button>
        <p role="status" className="text-sm empty:hidden">
          {addedEmail && `Added. They can now log in with ${addedEmail}.`}
        </p>
      </FieldGroup>
    </form>
  );
}
