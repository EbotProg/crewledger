import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { requireMember } from "@/lib/auth-guards";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const member = await requireMember();

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center gap-2 px-4">
          <Link href="/app" className="truncate font-semibold">
            {member.vesselName}
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center text-sm">
            <Link
              href="/app/expenses"
              className="flex h-11 items-center px-2 font-medium sm:px-3"
            >
              Expenses
            </Link>
            {member.role === "captain" && (
              <Link
                href="/app/charters"
                className="flex h-11 items-center px-2 font-medium sm:px-3"
              >
                Charters
              </Link>
            )}
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {children}
      </main>
    </>
  );
}
