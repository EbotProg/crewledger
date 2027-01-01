import type { Metadata } from "next";

import { OfflineApp } from "@/components/offline-app";

export const metadata: Metadata = {
  title: "Offline · Crewledger",
  robots: { index: false },
};

/** Kept on the phone by public/sw.js, so it must stay a static page. */
export const dynamic = "force-static";

export default function OfflinePage() {
  return <OfflineApp />;
}
