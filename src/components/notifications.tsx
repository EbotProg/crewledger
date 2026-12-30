"use client";

import { formatDistanceToNow } from "date-fns";
import { Bell, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { z } from "zod";

import { markNotificationsSeen } from "@/app/app/(shell)/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { allowChime, playChime } from "@/lib/chime";
import { cn } from "@/lib/utils";

const CHECK_EVERY_MS = 30_000;
const POPUP_MS = 8_000;

const notificationsSchema = z.object({
  /** How many expenses wait for the captain; always 0 for crew. */
  pending: z.number().int(),
  /** Newest first. */
  items: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      detail: z.string(),
      at: z.string(),
      unread: z.boolean(),
    }),
  ),
});
type Notifications = z.infer<typeof notificationsSchema>;
type Popup = { item: Notifications["items"][number]; others: number };

const NotificationsContext = createContext<Notifications>({
  pending: 0,
  items: [],
});

type NotificationsProviderProps = {
  initial: Notifications;
  children: ReactNode;
};

/**
 * Looks for news while the app is open: on every page change, when the person
 * comes back to it, and regularly. News pops up with a sound and refreshes the
 * page.
 */
export function NotificationsProvider({
  initial,
  children,
}: NotificationsProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [popup, setPopup] = useState<Popup>();
  const newestKnown = useRef(initial.items[0]?.at ?? "");

  useEffect(() => {
    const controller = new AbortController();

    async function check() {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/notifications", {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const latest = notificationsSchema.parse(await response.json());
        if (JSON.stringify(latest) === JSON.stringify(initial)) return;

        const news = latest.items.filter(
          (item) => item.unread && item.at > newestKnown.current,
        );
        if (news.length > 0) {
          newestKnown.current = news[0].at;
          setPopup({ item: news[0], others: news.length - 1 });
          // No sound on this device: the pop-up is enough.
          playChime().catch(() => undefined);
        }
        // Brings a new `initial`, and lists that match it.
        router.refresh();
      } catch {
        // Offline or leaving the page: keep what is shown.
      }
    }

    void check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [pathname, initial, router]);

  useEffect(() => {
    const allow = () => void allowChime().catch(() => undefined);
    window.addEventListener("click", allow);
    window.addEventListener("keydown", allow);
    return () => {
      window.removeEventListener("click", allow);
      window.removeEventListener("keydown", allow);
    };
  }, []);

  useEffect(() => {
    if (!popup) return;
    const timer = setTimeout(() => setPopup(undefined), POPUP_MS);
    return () => clearTimeout(timer);
  }, [popup]);

  return (
    <NotificationsContext value={initial}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 top-16 z-40 flex justify-center md:top-20 md:justify-end"
      >
        {popup && (
          <div className="pointer-events-auto flex w-full max-w-sm animate-in items-start gap-1 rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 fade-in-0 slide-in-from-top-2">
            <Link
              href={`/app/expenses/${popup.item.id}`}
              onClick={() => setPopup(undefined)}
              className="min-w-0 flex-1 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span className="block font-medium">{popup.item.title}</span>
              <span className="line-clamp-2 text-muted-foreground">
                {popup.item.detail}
              </span>
              {popup.others > 0 && (
                <span className="block text-xs text-muted-foreground">
                  and {popup.others} more
                </span>
              )}
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label="Dismiss"
              onClick={() => setPopup(undefined)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </NotificationsContext>
  );
}

/** How many expenses are waiting for the captain. */
export function usePendingCount() {
  return useContext(NotificationsContext).pending;
}

/** The bell in the header. Closing its list marks what it showed as read. */
export function NotificationBell() {
  const { items } = useContext(NotificationsContext);
  // Clears the number at once, before the server's answer.
  const [seenUpTo, setSeenUpTo] = useState("");
  const isUnread = (item: Notifications["items"][number]) =>
    item.unread && item.at > seenUpTo;
  const unread = items.filter(isUnread).length;

  function onOpenChange(open: boolean) {
    if (open || unread === 0) return;
    setSeenUpTo(items[0].at);
    // If this fails, they are simply unread again on the next visit.
    markNotificationsSeen(items[0].at).catch(() => undefined);
  }

  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        aria-label={
          unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
        }
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-primary-foreground/10 focus-visible:ring-3 focus-visible:ring-ring"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal px-1 text-xs font-semibold text-teal-foreground tabular-nums ring-2 ring-primary"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        collisionPadding={16}
        className="max-h-[min(28rem,var(--radix-dropdown-menu-content-available-height))] w-80 max-w-[calc(100vw-2rem)]"
      >
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 && (
          <p className="px-1.5 py-6 text-center text-sm text-muted-foreground">
            Nothing yet.
          </p>
        )}
        {items.map((item) => (
          <DropdownMenuItem key={item.id} asChild className="items-start gap-2">
            <Link href={`/app/expenses/${item.id}`} className="py-2">
              <span
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  isUnread(item) && "bg-teal",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className={cn("block", isUnread(item) && "font-medium")}>
                  {item.title}
                  {isUnread(item) && <span className="sr-only"> (unread)</span>}
                </span>
                <span className="line-clamp-2 text-muted-foreground">
                  {item.detail}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {formatDistanceToNow(item.at, { addSuffix: true })}
                </span>
              </span>
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
