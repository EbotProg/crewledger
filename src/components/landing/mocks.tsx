import { FileDown } from "lucide-react";
import type { ReactNode } from "react";

import {
  sampleApa,
  sampleConversionLine,
  sampleReport,
} from "@/lib/landing-sample";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-[11px] leading-4 font-medium",
        status === "Approved" ? "bg-primary/10 text-primary" : "bg-gold/20 text-foreground",
      )}
    >
      {status}
    </span>
  );
}

export function HeroMock() {
  return (
    <div className="rounded-lg bg-tint p-5 sm:p-8">
      <div className="relative z-10 mr-6 rounded-lg border bg-card p-5 sm:mr-16">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">APA remaining</p>
          <p className="truncate text-xs text-muted-foreground">{sampleApa.charter}</p>
        </div>
        <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
          {sampleApa.remaining}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">left of {sampleApa.budgetRounded}</p>
        <div
          role="progressbar"
          aria-label="APA spent"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={sampleApa.percentSpent}
          className="mt-4 h-2 overflow-hidden rounded-full bg-tint"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${sampleApa.percentSpent}%` }} />
        </div>
        <div className="mt-2 flex justify-between gap-3 text-xs text-muted-foreground tabular-nums">
          <span>{sampleApa.spent} spent</span>
          <span>{sampleApa.percentSpent}%</span>
        </div>
      </div>

      <div className="-mt-6 ml-6 rounded-lg border bg-card px-5 pt-10 pb-2 sm:ml-12">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Expenses</p>
        <ul className="mt-1 divide-y">
          {sampleApa.recent.map((e) => (
            <li key={e.merchant} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{e.merchant}</p>
                <p className="truncate text-xs text-muted-foreground">{e.category}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums">{e.amount}</p>
                <StatusBadge status={e.status} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true" className="h-64 overflow-hidden rounded-lg bg-tint px-6 pt-8">
      <div className="mx-auto h-full w-48 rounded-t-3xl border border-b-0 bg-card px-3 pt-3">
        <div className="mx-auto h-1 w-10 rounded-full bg-border" />
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function SnapScreen() {
  const receipt = sampleApa.recent[0];
  return (
    <PhoneFrame>
      <div className="rounded-md border bg-background p-3">
        <p className="text-[11px] font-semibold">{receipt.merchant}</p>
        <div className="mt-2 space-y-1.5">
          <div className="h-1 w-full rounded-full bg-border" />
          <div className="h-1 w-4/5 rounded-full bg-border" />
          <div className="h-1 w-3/5 rounded-full bg-border" />
        </div>
        <div className="mt-3 flex justify-between text-[11px] font-semibold tabular-nums">
          <span>Total</span>
          <span>{receipt.amount}</span>
        </div>
      </div>
      <div className="mt-4 flex flex-col items-center gap-2">
        <span className="flex size-10 items-center justify-center rounded-full border-2 border-primary">
          <span className="size-7 rounded-full bg-primary" />
        </span>
        <span className="text-[11px] text-muted-foreground">Take photo of receipt</span>
      </div>
    </PhoneFrame>
  );
}

export function ApproveScreen() {
  const expense = sampleApa.recent[2];
  return (
    <PhoneFrame>
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">To approve</p>
      <div className="mt-2 rounded-md border bg-background p-3">
        <p className="truncate text-xs font-semibold">{expense.merchant}</p>
        <p className="text-[11px] text-muted-foreground">{expense.category}</p>
        <p className="mt-2 text-lg font-semibold tracking-tight tabular-nums">{expense.amount}</p>
        <p className="text-[10px] text-muted-foreground">{sampleConversionLine}</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-[11px] font-medium">
        <span className="rounded-md bg-primary py-1.5 text-primary-foreground">Approve</span>
        <span className="rounded-md border py-1.5">Reject</span>
      </div>
    </PhoneFrame>
  );
}

export function ExportScreen() {
  const rows = [
    { label: "Expenses", value: String(sampleReport.expenses) },
    { label: "Receipts", value: String(sampleReport.receipts) },
    { label: "Total spent", value: sampleApa.spent },
  ];
  return (
    <PhoneFrame>
      <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Charter report</p>
      <dl className="mt-2 divide-y rounded-md border bg-background px-3 text-[11px]">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-2 py-2">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="font-semibold tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-center justify-center gap-1.5 rounded-md bg-primary py-1.5 text-[11px] font-medium text-primary-foreground">
        <FileDown className="size-3" />
        Export CSV
      </div>
      <p className="mt-2 truncate text-center text-[10px] text-muted-foreground">{sampleReport.fileName}</p>
    </PhoneFrame>
  );
}

export function SpendChart() {
  const max = Math.max(...sampleApa.dailySpend.map((d) => d.amount));
  return (
    <div
      role="img"
      aria-label={`Daily APA spend, ${sampleApa.charter}: ${sampleApa.spent} spent, ${sampleApa.remaining} left`}
      className="mt-6 rounded-lg border bg-background p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-xs text-muted-foreground">Daily spend · {sampleApa.charter}</p>
        <p className="text-sm font-semibold tabular-nums">
          {sampleApa.remaining} <span className="font-normal text-muted-foreground">left</span>
        </p>
      </div>
      <div className="mt-5 grid grid-cols-8 items-end gap-2 sm:gap-3">
        {sampleApa.dailySpend.map((d) => (
          <div key={d.day} className="flex flex-col items-center gap-2">
            {d.amount > 0 ? (
              <div
                className={cn("w-full rounded-sm", d.today ? "bg-gold" : "bg-primary")}
                style={{ height: Math.round((d.amount / max) * 112) }}
              />
            ) : (
              <div className="h-1.5 w-full rounded-sm bg-border" />
            )}
            <span className="text-[11px] text-muted-foreground tabular-nums">{d.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
