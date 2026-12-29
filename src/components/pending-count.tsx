"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { z } from "zod";

const CHECK_EVERY_MS = 30_000;
const responseSchema = z.object({ count: z.number().int() });

type Count = { count: number };
type PendingCountProviderProps = { initial: Count; children: ReactNode };

const PendingCountContext = createContext(0);

/**
 * Keeps the number of waiting expenses up to date while the captain has the
 * app open: on every page change, when they come back to it, and regularly.
 */
export function PendingCountProvider({
  initial,
  children,
}: PendingCountProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  // A newer number from the server (a new `initial`) replaces the checked one.
  const [checked, setChecked] = useState<Count & { since: Count }>();
  const count = checked?.since === initial ? checked.count : initial.count;

  useEffect(() => {
    const controller = new AbortController();

    async function check() {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/approvals/count", {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const latest = responseSchema.parse(await response.json()).count;
        if (latest === count) return;
        setChecked({ count: latest, since: initial });
        // The open list has to match the number in the menu.
        if (pathname === "/app/approvals") router.refresh();
      } catch {
        // Offline or leaving the page: keep the last number.
      }
    }

    void check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [pathname, count, initial, router]);

  return (
    <PendingCountContext value={count}>{children}</PendingCountContext>
  );
}

export function usePendingCount() {
  return useContext(PendingCountContext);
}
