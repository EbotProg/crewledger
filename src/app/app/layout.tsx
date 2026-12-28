import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { requireMember } from "@/lib/auth-guards";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const member = await requireMember();

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-4">
          <Link href="/app" className="truncate font-semibold">
            {member.vesselName}
          </Link>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {children}
      </main>
    </>
  );
}
