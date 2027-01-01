"use client";

import { LogOut, Users } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

import { logOut } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUnsent } from "@/components/unsent-expenses";
import { clearSnapshot } from "@/lib/phone-store";

type AccountMenuProps = {
  userId: string;
  name: string;
  role: string;
  isCaptain: boolean;
};

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();
}

export function AccountMenu({
  userId,
  name,
  role,
  isCaptain,
}: AccountMenuProps) {
  const [isPending, startTransition] = useTransition();
  const unsent = useUnsent(userId).length;

  async function onLogOut() {
    // The next person on this phone must not see this vessel offline.
    await clearSnapshot().catch(() => undefined);
    await logOut();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account: ${name}, ${role}`}
        className="flex h-11 cursor-pointer items-center gap-3 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="hidden max-w-40 text-right leading-tight lg:block">
          <span className="block truncate text-sm font-medium">{name}</span>
          <span className="block text-xs text-primary-foreground/70">
            {role}
          </span>
        </span>
        <Avatar className="size-9">
          <AvatarFallback className="bg-teal text-sm font-semibold text-teal-foreground">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block truncate text-sm text-foreground">{name}</span>
          <span className="block font-normal">{role}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isCaptain && (
          <DropdownMenuItem asChild className="h-11 md:hidden">
            <Link href="/app/crew">
              <Users aria-hidden="true" />
              Crew
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="h-11"
          disabled={isPending}
          onSelect={() => startTransition(onLogOut)}
        >
          <LogOut aria-hidden="true" />
          Log out
        </DropdownMenuItem>
        {unsent > 0 && (
          <p className="px-1.5 pb-1.5 text-xs text-muted-foreground">
            {unsent} not sent yet. They stay on this phone and are sent the next
            time you log in here.
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
