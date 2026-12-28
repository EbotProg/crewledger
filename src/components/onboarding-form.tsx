"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { createVessel } from "@/app/onboarding/actions";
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
import { COMMON_CURRENCIES } from "@/lib/currencies";
import { vesselSchema, type VesselValues } from "@/lib/validation";

export function OnboardingForm() {
  const { control, formState, handleSubmit, setError } = useForm<VesselValues>({
    resolver: zodResolver(vesselSchema),
    defaultValues: { name: "", baseCurrency: "EUR" },
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await createVessel(values);
    if (result?.error) setError("root", { message: result.error });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          control={control}
          name="name"
          label="Vessel name"
          placeholder="M/Y Aurora"
        />
        <Controller
          control={control}
          name="baseCurrency"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="baseCurrency">Base currency</FieldLabel>
              <Select
                name={field.name}
                value={field.value}
                onValueChange={field.onChange}
              >
                <SelectTrigger
                  id="baseCurrency"
                  ref={field.ref}
                  onBlur={field.onBlur}
                  aria-invalid={fieldState.invalid}
                  className="w-full data-[size=default]:h-11"
                >
                  <SelectValue />
                </SelectTrigger>
                {/* Rendered outside the page wrapper, so it needs the palette itself. */}
                <SelectContent className="theme-landing">
                  {COMMON_CURRENCIES.map((currency) => (
                    <SelectItem key={currency} value={currency}>
                      {currency}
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
          {formState.isSubmitting ? "Creating vessel…" : "Create vessel"}
        </Button>
      </FieldGroup>
    </form>
  );
}
