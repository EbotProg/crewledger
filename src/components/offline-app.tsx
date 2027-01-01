"use client";

import { Plus, Ship, WifiOff } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { ActiveCharterCard } from "@/components/active-charter-card";
import { NewExpense } from "@/components/new-expense";
import { UnsentExpenses } from "@/components/unsent-expenses";
import { Button } from "@/components/ui/button";
import { readSnapshot, type Snapshot } from "@/lib/phone-store";
import { isReachable } from "@/lib/upload-receipt";

const CHECK_EVERY_MS = 5_000;
const NEW = "#new";
const EDIT = "#edit=";

function useHash() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("hashchange", onChange);
      return () => window.removeEventListener("hashchange", onChange);
    },
    () => window.location.hash,
    () => "",
  );
}

/** The app without internet, from what this phone saved earlier. */
export function OfflineApp() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>();
  const hash = useHash();
  const isForm = hash === NEW || hash.startsWith(EDIT);

  useEffect(() => {
    readSnapshot().then(
      (found) => setSnapshot(found ?? null),
      (error: unknown) => {
        console.error("Could not read what this phone saved", error);
        setSnapshot(null);
      },
    );
  }, []);

  // Back to the real app as soon as it can be reached, but never in the
  // middle of typing.
  useEffect(() => {
    if (isForm) return;
    let isCurrent = true;
    const check = async () => {
      if (document.hidden) return;
      if ((await isReachable()) && isCurrent) window.location.replace("/app");
    };
    void check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [isForm]);

  if (snapshot === undefined) return null;
  if (snapshot === null) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">No internet</h1>
        <p className="max-w-sm text-muted-foreground">
          To log expenses without internet, first open Crewledger on this phone
          and log in while you have internet.
        </p>
        <Button className="h-11 px-6" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </main>
    );
  }

  if (isForm) {
    return (
      <NewExpense
        key={hash}
        unsentId={hash.startsWith(EDIT) ? hash.slice(EDIT.length) : undefined}
        userId={snapshot.userId}
        baseCurrency={snapshot.baseCurrency}
        currencies={snapshot.currencies}
        charters={snapshot.charters}
        defaultCharterId={snapshot.defaultCharterId}
        uploadFolder=""
        locale={snapshot.locale}
        offlineRates={snapshot.rates}
        homeHref="#"
      />
    );
  }

  const savedAt = new Intl.DateTimeFormat(snapshot.locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(snapshot.savedAt);

  return (
    <div className="flex-1 bg-sand">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between gap-4 px-4">
          <span className="flex min-w-0 items-center gap-2 font-semibold tracking-tight">
            <Ship className="size-5 shrink-0 text-teal" aria-hidden="true" />
            <span className="truncate">{snapshot.vesselName}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1 text-sm">
            <WifiOff className="size-4" aria-hidden="true" />
            Offline
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl px-4 pt-5 pb-12">
        <h1 className="sr-only">Crewledger without internet</h1>
        <UnsentExpenses
          userId={snapshot.userId}
          locale={snapshot.locale}
          editHref={EDIT}
        />
        {snapshot.currentCharter && (
          <>
            <ActiveCharterCard
              charter={snapshot.currentCharter}
              baseCurrency={snapshot.baseCurrency}
              locale={snapshot.locale}
              linked={false}
            />
            <p className="mt-2 text-sm text-muted-foreground">
              As of {savedAt}. Expenses waiting on this phone are not included.
            </p>
          </>
        )}
        <a
          href={NEW}
          className="mt-5 flex h-14 items-center justify-center gap-2 rounded-xl bg-teal px-6 text-base font-semibold text-teal-foreground transition-colors hover:bg-teal/90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden"
        >
          <Plus className="size-5" aria-hidden="true" />
          Log expense
        </a>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          The rest of Crewledger is back when you have internet.
        </p>
      </main>
    </div>
  );
}
