"use client";

import { formatDistanceToNow } from "date-fns";
import { Bell, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { z } from "zod";

import {
  markExpensesViewed,
  markNotificationsSeen,
} from "@/app/app/(shell)/actions";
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

/** Fast while someone is using the app, slow when it is only left open. */
const CHECK_EVERY_MS = 2_000;
const IDLE_CHECK_EVERY_MS = 30_000;
const IDLE_AFTER_MS = 5 * 60_000;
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
type Item = Notifications["items"][number];
type Popup = { item: Item; others: number };

type NotificationsState = Notifications & {
  /** Clears these at once on screen; saving that is up to the caller. */
  clear: (items: Item[]) => void;
};

const NotificationsContext = createContext<NotificationsState>({
  pending: 0,
  items: [],
  clear: () => undefined,
});

/** An expense can be news twice: when it is logged and when it is reviewed. */
const keyOf = (item: Item) => `${item.id} ${item.at}`;

type NotificationsProviderProps = {
  initial: Notifications;
  /** Someone is filling in a form: only announce, never refresh or leave. */
  isForm?: boolean;
  children: ReactNode;
};

/**
 * Looks for news while the app is open: on every page change, when the person
 * comes back to it, and regularly. News pops up with a sound and refreshes the
 * page.
 */
export function NotificationsProvider({
  initial,
  isForm = false,
  children,
}: NotificationsProviderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [popup, setPopup] = useState<Popup>();
  const [cleared, setCleared] = useState<ReadonlySet<string>>(new Set());
  const clear = useCallback(
    (items: Item[]) =>
      setCleared((before) => new Set([...before, ...items.map(keyOf)])),
    [],
  );
  const items = initial.items.map((item) => ({
    ...item,
    unread: item.unread && !cleared.has(keyOf(item)),
  }));
  const newestKnown = useRef(initial.items[0]?.at ?? "");
  const lastUsedAt = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let isChecking = false;

    /** Waits for the answer before planning the next check. */
    async function run() {
      if (isChecking) return;
      isChecking = true;
      clearTimeout(timer);
      await check();
      isChecking = false;
      // Coming back to the app starts the checks again.
      if (controller.signal.aborted || document.hidden) return;
      const isIdle = Date.now() - lastUsedAt.current > IDLE_AFTER_MS;
      timer = setTimeout(run, isIdle ? IDLE_CHECK_EVERY_MS : CHECK_EVERY_MS);
    }

    function onUse() {
      const wasIdle = Date.now() - lastUsedAt.current > IDLE_AFTER_MS;
      lastUsedAt.current = Date.now();
      if (wasIdle) void run();
    }

    function onReturn() {
      lastUsedAt.current = Date.now();
      void run();
    }

    async function check() {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/notifications", {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const latest = notificationsSchema.parse(await response.json());
        // First, as a refresh may already have brought news into the page.
        const news = latest.items.filter(
          (item) => item.unread && item.at > newestKnown.current,
        );
        if (news.length > 0) {
          newestKnown.current = news[0].at;
          setPopup({ item: news[0], others: news.length - 1 });
          // No sound on this device: the pop-up is enough.
          playChime().catch(() => undefined);
        }
        if (isForm) return;
        if (JSON.stringify(latest) === JSON.stringify(initial)) return;
        // Brings a new `initial`, and lists that match it.
        router.refresh();
      } catch {
        // Offline or leaving the page: keep what is shown.
      }
    }

    // A page change or fresh news: someone is here, or there is a reason to be.
    onReturn();
    const uses = ["pointerdown", "keydown", "scroll"] as const;
    uses.forEach((use) =>
      window.addEventListener(use, onUse, { passive: true }),
    );
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      controller.abort();
      clearTimeout(timer);
      uses.forEach((use) => window.removeEventListener(use, onUse));
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [pathname, initial, isForm, router]);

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
    <NotificationsContext value={{ pending: initial.pending, items, clear }}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 top-16 z-40 flex justify-center md:top-20 md:justify-end"
      >
        {popup && (
          <div className="pointer-events-auto flex w-full max-w-sm animate-in items-start gap-1 rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 fade-in-0 slide-in-from-top-2">
            {isForm ? (
              <div className="min-w-0 flex-1 px-3 py-2 text-sm">
                <PopupText {...popup} />
              </div>
            ) : (
              <Link
                href={`/app/expenses/${popup.item.id}`}
                onClick={() => setPopup(undefined)}
                className="min-w-0 flex-1 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <PopupText {...popup} />
              </Link>
            )}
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

function PopupText({ item, others }: Popup) {
  return (
    <>
      <span className="block font-medium">{item.title}</span>
      <span className="line-clamp-2 text-muted-foreground">{item.detail}</span>
      {others > 0 && (
        <span className="block text-xs text-muted-foreground">
          and {others} more
        </span>
      )}
    </>
  );
}

/** How many expenses are waiting for the captain. */
export function usePendingCount() {
  return useContext(NotificationsContext).pending;
}

/**
 * For pages that show expenses: seeing one there is as good as reading its
 * notification in the bell.
 */
export function MarkViewed({ expenseIds }: { expenseIds: string[] }) {
  const { items, clear } = useContext(NotificationsContext);

  useEffect(() => {
    const viewed = items.filter(
      (item) => item.unread && expenseIds.includes(item.id),
    );
    if (viewed.length === 0) return;
    clear(viewed);
    // If this fails, they are simply unread again on the next visit.
    markExpensesViewed(viewed.map((item) => item.id)).catch(() => undefined);
  }, [items, expenseIds, clear]);

  return null;
}

/** The bell in the header. Closing its list marks what it showed as read. */
export function NotificationBell() {
  const { items, clear } = useContext(NotificationsContext);
  const unread = items.filter((item) => item.unread).length;

  function onOpenChange(open: boolean) {
    if (open || unread === 0) return;
    clear(items);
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
                  item.unread && "bg-teal",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className={cn("block", item.unread && "font-medium")}>
                  {item.title}
                  {item.unread && <span className="sr-only"> (unread)</span>}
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
