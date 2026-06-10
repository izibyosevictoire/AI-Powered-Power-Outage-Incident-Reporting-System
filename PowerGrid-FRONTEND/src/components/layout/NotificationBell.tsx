import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { ListPagination } from "../common/ListPagination";
import { usePagination } from "../../hooks/usePagination";
import {
  notificationBellSubtitle,
  type AppNotification,
} from "../../lib/appNotifications";
import { messageDotClass } from "../../lib/brandConfig";

const toneStyles: Record<AppNotification["tone"], string> = {
  warning: "border-amber-200 bg-amber-50",
  info: "border-blue-100 bg-[#F8FBFF]",
  success: "border-emerald-200 bg-emerald-50",
};

function toneDot(tone: AppNotification["tone"]) {
  if (tone === "warning") return messageDotClass("warning");
  if (tone === "success") return messageDotClass("success");
  return messageDotClass("info");
}

export function NotificationBell() {
  const { user } = useAuth();
  const { items, unreadCount, loading, readIds, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelSubtitle = user ? notificationBellSubtitle(user.role) : "Alerts";
  const pagination = usePagination(items, 6);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-md border border-gray-200 p-2 text-[#005BAA] transition hover:bg-[#EAF3FC]"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[min(100vw-2rem,22rem)] overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-gray-100 bg-[#FFFFFF] px-3 py-2.5">
            <div>
              <p className="text-xs font-semibold text-gray-900">Notifications</p>
              <p className="text-[10px] text-gray-500">
                {panelSubtitle}
                {loading ? "  |  updating..." : unreadCount > 0 ? `  |  ${unreadCount} unread` : "  |  up to date"}
              </p>
            </div>
            {items.length > 0 ? (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-[#005BAA] hover:bg-white"
                title="Mark all as read"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                All read
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 ? (
              <div className="flex items-center justify-center gap-2 px-4 py-8 text-xs text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#005BAA]" />
                Loading alerts...
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-gray-500">No alerts right now. Check back after activity on your account.</p>
            ) : (
              <ul className="divide-y divide-gray-100 p-2">
                {pagination.paginatedItems.map((item) => {
                  const unread = !readIds.has(item.id);
                  const content = (
                    <div
                      className={`flex gap-2 rounded-lg border p-2.5 text-left transition ${toneStyles[item.tone]} ${
                        unread ? "ring-1 ring-slate-200" : "opacity-90"
                      }`}
                    >
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${toneDot(item.tone)}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-gray-900">{item.title}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-gray-700">{item.message}</p>
                        {item.time ? <p className="mt-1 text-[10px] text-gray-500">{item.time}</p> : null}
                      </div>
                    </div>
                  );

                  return (
                    <li key={item.id} className="py-0.5">
                      {item.href ? (
                        <Link
                          to={item.href}
                          onClick={() => {
                            markRead(item.id);
                            setOpen(false);
                          }}
                          className="block"
                        >
                          {content}
                        </Link>
                      ) : (
                        <button type="button" className="block w-full" onClick={() => markRead(item.id)}>
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-gray-100 bg-[#FFFFFF] px-3 py-2">
            <ListPagination
              compact
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              onPageChange={pagination.setPage}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
