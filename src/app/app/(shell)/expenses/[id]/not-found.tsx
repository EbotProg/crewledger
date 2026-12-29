import { BackLink } from "@/components/back-link";

export default function ExpenseNotFound() {
  return (
    <>
      <BackLink href="/app/expenses" label="All expenses" />
      <div className="mt-5 rounded-2xl border bg-card px-6 py-14 text-center">
        <h1 className="text-lg font-semibold tracking-tight">
          Expense not found
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          It may have been deleted, or the link is wrong.
        </p>
      </div>
    </>
  );
}
