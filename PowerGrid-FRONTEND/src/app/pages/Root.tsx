import { useState, useEffect } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router";
import {
  LayoutDashboard,
  FileText,
  Map,
  BarChart3,
  Users,
  MessageSquare,
  BookOpen,
  Settings as SettingsIcon,
  Bell,
  Menu,
  X,
  LogOut,
  Truck,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";
import { useAuth, UserRole } from "../lib/auth-context";

interface NavItem {
  path: string;
  label: string;
  icon: any;
  roles: UserRole[];
}

const allNavItems: NavItem[] = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["customer", "staff", "supervisor", "manager", "administrator"] },
  { path: "/report", label: "Report Incident", icon: FileText, roles: ["customer", "staff", "supervisor", "manager", "administrator"] },
  { path: "/incidents", label: "Incidents", icon: FileText, roles: ["customer", "staff", "supervisor", "manager", "administrator"] },
  { path: "/map", label: "Outage Map", icon: Map, roles: ["customer", "staff", "supervisor", "manager", "administrator"] },
  { path: "/analytics", label: "Analytics", icon: BarChart3, roles: ["supervisor", "manager", "administrator"] },
  { path: "/resources", label: "Resources", icon: Truck, roles: ["staff", "supervisor", "manager", "administrator"] },
  { path: "/communications", label: "Communications", icon: MessageSquare, roles: ["staff", "supervisor", "manager", "administrator"] },
  { path: "/knowledge", label: "Knowledge Base", icon: BookOpen, roles: ["customer", "staff", "supervisor", "manager", "administrator"] },
  { path: "/users", label: "User Management", icon: Users, roles: ["manager", "administrator"] },
  { path: "/settings", label: "Settings", icon: SettingsIcon, roles: ["customer", "staff", "supervisor", "manager", "administrator"] },
];

export default function Root() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  if (!user) {
    return null;
  }

  // Filter navigation items based on user role and customize labels
  const navItems = allNavItems
    .filter(item => item.roles.includes(user.role))
    .map(item => {
      // Customize label for customers
      if (user.role === "customer" && item.path === "/incidents") {
        return { ...item, label: "My Reports" };
      }
      return item;
    });

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getUserInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleDisplay = (role: UserRole) => {
    return role.charAt(0).toUpperCase() + role.slice(1);
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar for desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-900">PowerGrid AI</h1>
          <p className="text-sm text-gray-500">Incident Reporting</p>
        </div>
        <nav className="flex-1 p-4 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors",
                  isActive
                    ? "bg-[#EAF3FC] text-[#005BAA]"
                    : "text-gray-700 hover:bg-gray-100"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-[#EAF3FC] flex items-center justify-center">
              <span className="text-sm font-medium text-[#005BAA]">{getUserInitials(user.name)}</span>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">{user.name}</p>
              <p className="text-xs text-gray-500">{getRoleDisplay(user.role)}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-gray-700"
            onClick={handleLogout}
          >
            <LogOut className="w-5 h-5 mr-3" />
            <span className="text-sm">Logout</span>
          </Button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="absolute left-0 top-0 bottom-0 w-64 bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h1 className="text-xl font-bold text-gray-900">PowerGrid AI</h1>
                <p className="text-sm text-gray-500">Incident Reporting</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
            <nav className="p-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg mb-1 transition-colors",
                      isActive
                        ? "bg-[#EAF3FC] text-[#005BAA]"
                        : "text-gray-700 hover:bg-gray-100"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </Button>
              <h2 className="text-lg font-semibold text-gray-900">
                {navItems.find((item) => item.path === location.pathname)?.label || "Dashboard"}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="relative">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </Button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}