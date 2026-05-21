import { useMemo, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import { Bell, Menu, X } from "lucide-react";
import { NAV_ITEMS } from "../../data/mockData";
import { useAuth } from "../../hooks/useAuth";

const PAGE_LABELS: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/report": "Report Incident",
  "/incidents": "Incidents",
  "/map": "Outage Map",
  "/classification": "AI Classification",
  "/monitoring": "Incident Monitoring",
  "/analytics": "Analytics",
  "/predictive": "Predictive Analytics",
  "/rca": "Root Cause Analysis",
  "/resources": "Dispatch & Resources",
  "/communications": "Communications",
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

function UserBadge() {
  const { user } = useAuth();
  if (!user) return null;
  const displayRole = user.role === "staff" ? "technician" : user.role;
  const initials = user.name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex items-center gap-3 rounded-lg border border-blue-300/30 bg-white/10 px-3 py-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-semibold text-white">
        {initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs capitalize text-blue-100">{displayRole}</p>
      </div>
    </div>
  );
}

function Sidebar({ close }: { close?: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const items = useMemo(() => {
    if (!user) return [];
    return NAV_ITEMS.filter((item) => item.roles.includes(user.role)).map((item) =>
      user.role === "customer" && item.path === "/incidents"
        ? { ...item, label: "My Reports" }
        : item,
    );
  }, [user]);

  return (
    <aside className="flex h-full w-full flex-col border-r border-blue-900/40 bg-gradient-to-b from-[#005BAA] to-[#003F7D]">
      <div className="border-b border-blue-300/25 px-6 py-6">
        <p className="text-xl font-bold text-white">PowerGrid</p>
        <p className="text-sm text-blue-100">Incident Reporting</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {items.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={close}
              className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-white text-[#005BAA]" : "text-blue-50 hover:bg-white/15"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-blue-300/25 p-4">
        <UserBadge />
        <button
          type="button"
          className="w-full rounded-lg border border-blue-300/30 bg-white/10 px-3 py-2 text-left text-sm font-medium text-white hover:bg-white/20"
          onClick={() => {
            logout();
            navigate("/login");
          }}
        >
          Logout
        </button>
      </div>
    </aside>
  );
}

export function AppShell() {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-screen bg-[#f3f8fe]">
      <div className="hidden w-64 lg:block">
        <Sidebar />
      </div>

      {open ? (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-72" onClick={(event) => event.stopPropagation()}>
            <Sidebar close={() => setOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-blue-100 bg-white px-4 py-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-md border border-blue-200 p-2 text-[#005BAA] lg:hidden"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <h2 className="text-lg font-semibold text-[#003F7D]">{getPageTitle(location.pathname)}</h2>
          </div>
          <button type="button" className="relative rounded-md border border-blue-200 p-2 text-[#005BAA]">
            <Bell className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />
          </button>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
