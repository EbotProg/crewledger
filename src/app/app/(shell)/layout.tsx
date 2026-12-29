import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { requireMember } from "@/lib/auth-guards";

// The vessel name above the menu links to the dashboard.
const crewLinks = [{ href: "/app/expenses", label: "Expenses" }];
const captainLinks = [
  ...crewLinks,
  { href: "/app/approvals", label: "Approvals" },
  { href: "/app/charters", label: "Charters" },
  { href: "/app/reports", label: "Reports" },
  { href: "/app/crew", label: "Crew" },
];

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const member = await requireMember();
  const links = member.role === "captain" ? captainLinks : crewLinks;

  return (
    <>
      <header className="border-b">
        <div className="mx-auto w-full max-w-4xl px-4">
          <div className="flex h-14 items-center justify-between gap-4">
            <Link href="/app" className="truncate font-semibold">
              {member.vesselName}
            </Link>
            <LogoutButton />
          </div>
          <nav aria-label="Main" className="-mx-2 flex overflow-x-auto text-sm">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="flex h-11 shrink-0 items-center px-2 font-medium sm:px-3"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {children}
      </main>
    </>
  );
}
