"use client";

import { Button } from "@/components/ui/button";

export default function AppError() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        This page couldn&apos;t load
      </h1>
      <p className="max-w-sm text-muted-foreground">
        The connection may have dropped for a moment. Check your internet and
        try again.
      </p>
      {/* A full reload, because the layout failed as well. */}
      <Button className="h-11 px-6" onClick={() => window.location.reload()}>
        Try again
      </Button>
    </main>
  );
}
