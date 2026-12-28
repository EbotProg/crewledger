"use client";

import { useState, useTransition } from "react";

import { setCharterStatus } from "@/app/app/(shell)/charters/actions";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";

type CharterStatusButtonProps = { id: string; status: "active" | "closed" };

export function CharterStatusButton({ id, status }: CharterStatusButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const isOpen = status === "active";

  function onClick() {
    startTransition(async () => {
      const result = await setCharterStatus(id, isOpen ? "closed" : "active");
      setError(result?.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        className="h-11 px-4"
        disabled={isPending}
        onClick={onClick}
      >
        {isOpen ? "Close charter" : "Reopen charter"}
      </Button>
      <p className="text-sm text-muted-foreground">
        {isOpen
          ? "Closing stops new expenses from being logged to this charter."
          : "This charter is closed. No new expenses can be logged to it."}
      </p>
      <FieldError>{error}</FieldError>
    </div>
  );
}
