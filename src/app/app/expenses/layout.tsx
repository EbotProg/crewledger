import { NotificationsProvider } from "@/components/notifications";
import { requireMember } from "@/lib/auth-guards";
import { getNotifications } from "@/lib/notifications";

/** The full-screen expense forms, which have no header or bell. */
export default async function ExpenseFormLayout({
  children,
}: LayoutProps<"/app/expenses">) {
  const member = await requireMember();
  return (
    <NotificationsProvider initial={await getNotifications(member)} isForm>
      {children}
    </NotificationsProvider>
  );
}
