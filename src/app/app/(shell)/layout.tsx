import { Ship } from "lucide-react";
import Link from "next/link";

import { AccountMenu } from "@/components/account-menu";
import { BottomNav, HeaderNav } from "@/components/app-nav";
import {
  NotificationBell,
  NotificationsProvider,
} from "@/components/notifications";
import { OfflineSync } from "@/components/offline-sync";
import { requireMember } from "@/lib/auth-guards";
import { DEPARTMENT_LABELS } from "@/lib/expense-options";
import { getNotifications } from "@/lib/notifications";
import { receiptFolder } from "@/lib/receipts";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const member = await requireMember();
  const isCaptain = member.role === "captain";

  return (
    <NotificationsProvider initial={await getNotifications(member)}>
      <OfflineSync
        userId={member.userId}
        uploadFolder={receiptFolder(member)}
      />
      <div className="flex-1 bg-sand">
        <header className="sticky top-0 z-20 bg-primary text-primary-foreground">
          <div className="mx-auto grid h-14 max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 md:flex md:h-16">
            <Link
              href="/app"
              className="flex min-w-0 items-center gap-2 font-semibold tracking-tight"
            >
              <Ship className="size-5 shrink-0 text-teal" aria-hidden="true" />
              <span className="truncate">{member.vesselName}</span>
            </Link>
            <HeaderNav isCaptain={isCaptain} />
            <div className="flex items-center gap-2">
              <NotificationBell />
              <AccountMenu
                userId={member.userId}
                name={member.userName}
                role={
                  isCaptain ? "Captain" : DEPARTMENT_LABELS[member.department]
                }
                isCaptain={isCaptain}
              />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 pt-5 pb-28 md:pt-8 md:pb-12">
          {children}
        </main>
        <BottomNav isCaptain={isCaptain} />
      </div>
    </NotificationsProvider>
  );
}
