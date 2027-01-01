import { NotificationsProvider } from "@/components/notifications";
import { OfflineSync } from "@/components/offline-sync";
import { requireMember } from "@/lib/auth-guards";
import { getNotifications } from "@/lib/notifications";
import { receiptFolder } from "@/lib/receipts";

/** The full-screen expense forms, which have no header or bell. */
export default async function ExpenseFormLayout({
  children,
}: LayoutProps<"/app/expenses">) {
  const member = await requireMember();
  return (
    <NotificationsProvider initial={await getNotifications(member)} isForm>
      <OfflineSync
        userId={member.userId}
        uploadFolder={receiptFolder(member)}
        isForm
      />
      {children}
    </NotificationsProvider>
  );
}
