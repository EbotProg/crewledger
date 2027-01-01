"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import type { OfflineData } from "@/lib/offline-data";
import { onUnsentChange, writeSnapshot } from "@/lib/phone-store";
import { sendUnsent } from "@/lib/send-unsent";

const SEND_EVERY_MS = 30_000;
const SNAPSHOT_EVERY_MS = 5 * 60_000;

/** Shared by all layouts, and per person: another may log in on this phone. */
let lastSnapshot = { userId: "", at: 0 };

async function saveSnapshot(userId: string) {
  const response = await fetch("/api/offline-data");
  if (!response.ok) return;
  const data: OfflineData = await response.json();
  await writeSnapshot(data);
  lastSnapshot = { userId, at: Date.now() };
}

/** Lets the app open without internet, and keeps that version current. */
async function prepareOfflinePage() {
  // `next dev` changes its files without renaming them, so never keep those.
  if (process.env.NODE_ENV !== "production") return;
  if (!("serviceWorker" in navigator)) return;
  await navigator.serviceWorker.register("/sw.js");
  const { active } = await navigator.serviceWorker.ready;
  active?.postMessage("refresh");
}

type OfflineSyncProps = {
  userId: string;
  uploadFolder: string;
  /** Someone is filling in a form, which a refresh could disturb. */
  isForm?: boolean;
};

/**
 * While the app is open and online: sends what was logged without internet,
 * and saves what the phone needs for the next time there is none.
 */
export function OfflineSync({
  userId,
  uploadFolder,
  isForm = false,
}: OfflineSyncProps) {
  const router = useRouter();

  useEffect(() => {
    prepareOfflinePage().catch((error: unknown) =>
      console.warn("The app will not open offline", error),
    );
  }, []);

  useEffect(() => {
    let isBusy = false;

    async function sync() {
      if (isBusy || document.hidden) return;
      isBusy = true;
      try {
        const sent = await sendUnsent(userId, uploadFolder);
        if (sent > 0 && !isForm) router.refresh();
        const isOld =
          lastSnapshot.userId !== userId ||
          Date.now() - lastSnapshot.at > SNAPSHOT_EVERY_MS;
        if (sent > 0 || isOld) await saveSnapshot(userId);
      } catch {
        // No connection, or no storage on this phone: try again later.
      } finally {
        isBusy = false;
      }
    }

    void sync();
    const timer = setInterval(sync, SEND_EVERY_MS);
    const stopListening = onUnsentChange(() => void sync());
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      stopListening();
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [userId, uploadFolder, isForm, router]);

  return null;
}
