"use client";

import {
  CircleCheck,
  FileText,
  House,
  Receipt,
  Sailboat,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { usePendingCount } from "@/components/pending-count";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  icon: LucideIcon;
  href: string;
  /** On phones this link is in the account menu instead. */
  desktopOnly?: boolean;
};

const crewItems: NavItem[] = [
  { label: "Home", icon: House, href: "/app" },
  { label: "Expenses", icon: Receipt, href: "/app/expenses" },
];
const captainItems: NavItem[] = [
  ...crewItems,
  { label: "Approvals", icon: CircleCheck, href: "/app/approvals" },
  { label: "Charters", icon: Sailboat, href: "/app/charters" },
  { label: "Reports", icon: FileText, href: "/app/reports" },
  { label: "Crew", icon: Users, href: "/app/crew", desktopOnly: true },
];

type NavProps = { isCaptain: boolean };

/** How many expenses are waiting, next to "Approvals". Hidden at zero. */
function PendingBadge({ className }: { className?: string }) {
  const count = usePendingCount();
  if (count === 0) return null;
  return (
    <span
      className={cn(
        "flex h-5 min-w-5 items-center justify-center rounded-full bg-teal px-1.5 text-xs font-semibold text-teal-foreground tabular-nums",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
      <span className="sr-only"> waiting</span>
    </span>
  );
}

function useNavItems(isCaptain: boolean) {
  const pathname = usePathname();
  return (isCaptain ? captainItems : crewItems).map((item) => ({
    ...item,
    active:
      pathname === item.href ||
      (item.href !== "/app" && pathname.startsWith(`${item.href}/`)),
  }));
}

/** Links in the header, on larger screens. */
export function HeaderNav({ isCaptain }: NavProps) {
  return (
    <nav
      aria-label="Main"
      className="hidden flex-1 items-center justify-center gap-1 md:flex"
    >
      {useNavItems(isCaptain).map(({ href, label, active }) => (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-primary-foreground/10",
            active
              ? "bg-primary-foreground/10 text-primary-foreground"
              : "text-primary-foreground/70",
          )}
        >
          {label}
          {href === "/app/approvals" && <PendingBadge />}
        </Link>
      ))}
    </nav>
  );
}

/** Bar at the bottom of the screen, on phones. */
export function BottomNav({ isCaptain }: NavProps) {
  const items = useNavItems(isCaptain).filter((item) => !item.desktopOnly);

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items.map(({ href, label, icon: Icon, active }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-16 w-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "relative flex h-7 w-12 items-center justify-center rounded-full",
                  active && "bg-teal/20",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {href === "/app/approvals" && (
                  <PendingBadge className="absolute -top-1 left-7 ring-2 ring-background" />
                )}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
