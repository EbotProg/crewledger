"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { signUp } from "@/app/(auth)/actions";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { signupSchema, type SignupValues } from "@/lib/validation";

export function SignupForm() {
  const { control, formState, handleSubmit, setError } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    const result = await signUp(values);
    if (result?.error) setError("root", { message: result.error });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate>
      <FieldGroup>
        <TextField
          control={control}
          name="name"
          label="Your name"
          autoComplete="name"
        />
        <TextField
          control={control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
        />
        <TextField
          control={control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
        />
        <FieldError errors={[formState.errors.root]} />
        <Button type="submit" className="h-11" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </FieldGroup>
    </form>
  );
}
