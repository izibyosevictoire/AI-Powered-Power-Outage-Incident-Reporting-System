import { useEffect, useMemo, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { LogOut, Menu, Pin, PinOff, X } from "lucide-react";
import { ChatLauncher } from "./ChatLauncher";
import { NotificationBell } from "./NotificationBell";
import { roleLabel } from "../../lib/roles";
import { cn } from "../../app/components/ui/utils";
import { NAV_ITEMS } from "../../data/mockData";
import { useAuth } from "../../hooks/useAuth";
import { filterNavItems } from "../../lib/permissions";
import { AppFooter } from "./AppFooter";

const SIDEBAR_PIN_KEY = "powergrid-sidebar-pinned";
const SIDEBAR_WIDTH_EXPANDED = 256;
const SIDEBAR_WIDTH_COLLAPSED = 12;

const PAGE_LABELS: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/report": "Report Incident",
  "/incidents": "Incidents",
  "/map": "Outage Map",
  "/analytics": "Analytics",
  "/predictive": "Predictive Analytics",
  "/reports": "Overall Reports",
  "/resources": "Dispatch & Resources",
  "/knowledge": "Knowledge Base",
  "/users": "User Management",
  "/access-control": "Access Control",
  "/security-audit": "Security & Audit",
  "/settings": "Settings",
};

function getPageTitle(pathname: string) {
  if (pathname.startsWith("/incidents/")) return "Incident Details";
  return PAGE_LABELS[pathname] ?? "Dashboard";
}

function readSidebarPinned() {
  try {
    return localStorage.getItem(SIDEBAR_PIN_KEY) === "true";
  } catch {
    return false;
  }
}

function UserBadge({ expanded }: { expanded: boolean }) {
  const { user } = useAuth();
  if (!user) return null;
  const displayRole = roleLabel(user.role).toLowerCase();
  const initials = user.name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (!expanded) {
    return (
      <div
        className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-semibold text-white"
        title={user.name}
      >
        {initials}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-blue-300/30 bg-white/10 px-3 py-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-semibold text-white">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs capitalize text-blue-100">{displayRole}</p>
      </div>
    </div>
  );
}

type SidebarProps = {
  close?: () => void;
  expanded: boolean;
  pinned: boolean;
  onTogglePin: () => void;
  showPin?: boolean;
};

function Sidebar({ close, expanded, pinned, onTogglePin, showPin }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const items = useMemo(() => {
    if (!user) return [];
    return filterNavItems(NAV_ITEMS, user.role, user.permissions).map((item) =>
      user.role === "customer" && item.path === "/incidents" ? { ...item, label: "My Reports" } : item,
    );
  }, [user]);

  return (
    <aside className="flex h-full w-full flex-col border-r border-blue-900/40 bg-gradient-to-b from-[#005BAA] to-[#003F7D] shadow-lg">
      <div className="flex items-center justify-between gap-1 border-b border-blue-300/25 px-3 py-4">
        <div className={cn("min-w-0 overflow-hidden transition-all", expanded ? "w-auto opacity-100" : "w-0 opacity-0")}>
          <p className="truncate text-lg font-bold text-white">PowerGrid</p>
          <p className="truncate text-xs text-blue-100">Incident Reporting</p>
        </div>
        {showPin ? (
          <button
            type="button"
            onClick={onTogglePin}
            title={pinned ? "Unpin sidebar" : "Pin sidebar open"}
            className={cn(
              "shrink-0 rounded-lg p-1.5 text-blue-100 transition hover:bg-white/15 hover:text-white",
              expanded ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-2">
        {items.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={close}
              title={!expanded ? item.label : undefined}
              className={cn(
                "block rounded-lg py-2 text-sm font-medium transition-colors",
                expanded ? "px-3" : "px-2 text-center text-xs",
                active ? "bg-white text-[#005BAA] shadow-sm" : "text-blue-50 hover:bg-white/15",
              )}
            >
              {expanded ? <span className="truncate">{item.label}</span> : <span className="sr-only">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-blue-300/25 p-2">
        <UserBadge expanded={expanded} />
        <button
          type="button"
          className={cn(
            "w-full rounded-lg border border-blue-300/30 bg-white/10 text-sm font-medium text-white hover:bg-white/20",
            expanded ? "px-3 py-2 text-left" : "py-2 text-center text-xs",
          )}
          title={!expanded ? "Logout" : undefined}
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          {expanded ? (
            "Logout"
          ) : (
            <LogOut className="mx-auto h-4 w-4" aria-label="Logout" />
          )}
        </button>
      </div>
    </aside>
  );
}

export function AppShell() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pinned, setPinned] = useState(readSidebarPinned);
  const [sidebarHover, setSidebarHover] = useState(false);

  const sidebarExpanded = pinned || sidebarHover;
  const sidebarWidth = sidebarExpanded ? SIDEBAR_WIDTH_EXPANDED : SIDEBAR_WIDTH_COLLAPSED;

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_PIN_KEY, String(pinned));
    } catch {
      // ignore
    }
  }, [pinned]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event("resize"));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [sidebarWidth]);

  return (
    <div className="flex h-screen overflow-hidden bg-[#f3f8fe]">
      {/* Desktop: collapsed rail expands on hover */}
      <div
        className="relative z-30 hidden shrink-0 transition-[width] duration-200 ease-out lg:block"
        style={{ width: sidebarWidth }}
        onMouseEnter={() => setSidebarHover(true)}
        onMouseLeave={() => setSidebarHover(false)}
      >
        <div className="fixed inset-y-0 left-0 transition-[width] duration-200 ease-out" style={{ width: sidebarWidth }}>
          <Sidebar
            expanded={sidebarExpanded}
            pinned={pinned}
            showPin
            onTogglePin={() => setPinned((value) => !value)}
          />
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)}>
          <div className="h-full w-72" onClick={(event) => event.stopPropagation()}>
            <Sidebar close={() => setMobileOpen(false)} expanded pinned={false} onTogglePin={() => undefined} />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 py-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-md border border-gray-200 p-2 text-[#005BAA] lg:hidden"
              onClick={() => setMobileOpen((value) => !value)}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <h2 className="text-base font-semibold text-[#003F7D]">{getPageTitle(location.pathname)}</h2>
          </div>
          <div className="flex items-center gap-2">
            <ChatLauncher />
            <NotificationBell />
          </div>
        </header>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          <div className="min-w-0 flex-1 p-4 text-sm lg:p-5">
            <Outlet />
          </div>
          <AppFooter />
        </main>
      </div>
    </div>
  );
}
