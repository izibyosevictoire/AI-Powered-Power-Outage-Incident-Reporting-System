import { Navigate, Outlet, createBrowserRouter, useLocation } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { AuthPageLayout } from "../components/layout/AuthPageLayout";
import { useAuth } from "../hooks/useAuth";
import { canAccessPath, filterNavItems, firstAllowedPath } from "../lib/permissions";
import { NAV_ITEMS } from "../data/mockData";
import { AccessControlPage } from "../pages/AccessControlPage";
import { AnalyticsPage } from "../pages/AnalyticsPage";
import { DashboardPage } from "../pages/DashboardPage";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { IncidentDetailPage } from "../pages/IncidentDetailPage";
import { IncidentListPage } from "../pages/IncidentListPage";
import { KnowledgeBasePage } from "../pages/KnowledgeBasePage";
import { LandingPage } from "../pages/LandingPage";
import { LoginPage } from "../pages/LoginPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { OutageMapPage } from "../pages/OutageMapPage";
import { PredictiveAnalyticsPage } from "../pages/PredictiveAnalyticsPage";
import { RegisterPage } from "../pages/RegisterPage";
import { ReportIncidentPage } from "../pages/ReportIncidentPage";
import { ReportsPage } from "../pages/ReportsPage";
import { ResourcesPage } from "../pages/ResourcesPage";
import { SecurityAuditPage } from "../pages/SecurityAuditPage";
import { SettingsPage } from "../pages/SettingsPage";
import { UserManagementPage } from "../pages/UserManagementPage";

const PROTECTED_PATHS = [
  "/dashboard",
  "/report",
  "/incidents",
  "/map",
  "/reports",
  "/analytics",
  "/predictive",
  "/resources",
  "/knowledge",
  "/users",
  "/access-control",
  "/security-audit",
  "/settings",
];

function isProtectedPath(pathname: string) {
  if (PROTECTED_PATHS.includes(pathname)) return true;
  return pathname.startsWith("/incidents/");
}

function RequireAuth() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.mustChangePassword) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const normalizedPath = location.pathname.startsWith("/incidents/") ? "/incidents" : location.pathname;

  if (normalizedPath === "/settings" || normalizedPath === "/report") {
    if (normalizedPath === "/report" && !canAccessPath(user.permissions, "/report")) {
      return <Navigate to={firstAllowedPath(user.role, user.permissions)} replace />;
    }
    return <AppShell />;
  }

  if (!canAccessPath(user.permissions, normalizedPath)) {
    const allowedNav = filterNavItems(NAV_ITEMS, user.role, user.permissions);
    const fallbackPath = allowedNav[0]?.path ?? firstAllowedPath(user.role, user.permissions);
    return <Navigate to={fallbackPath} replace />;
  }

  return <AppShell />;
}

function GuestOnly() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return (
    <AuthPageLayout>
      <Outlet />
    </AuthPageLayout>
  );
}

function RootRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
}

function CatchAllRedirect() {
  const location = useLocation();
  if (isProtectedPath(location.pathname)) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <NotFoundPage />;
}

export const router = createBrowserRouter([
  { path: "/", Component: LandingPage },
  { path: "/home", Component: RootRedirect },
  {
    Component: GuestOnly,
    children: [
      { path: "/login", Component: LoginPage },
      { path: "/forgot-password", Component: ForgotPasswordPage },
      { path: "/register", Component: RegisterPage },
    ],
  },
  {
    Component: RequireAuth,
    children: [
      { path: "/dashboard", Component: DashboardPage },
      { path: "/report", Component: ReportIncidentPage },
      { path: "/incidents", Component: IncidentListPage },
      { path: "/incidents/:id", Component: IncidentDetailPage },
      { path: "/map", Component: OutageMapPage },
      { path: "/classification", element: <Navigate to="/incidents" replace /> },
      { path: "/monitoring", element: <Navigate to="/reports" replace /> },
      { path: "/reports", Component: ReportsPage },
      { path: "/analytics", Component: AnalyticsPage },
      { path: "/predictive", Component: PredictiveAnalyticsPage },
      { path: "/rca", element: <Navigate to="/incidents" replace /> },
      { path: "/resources", Component: ResourcesPage },
      { path: "/communications", element: <Navigate to="/dashboard" replace /> },
      { path: "/knowledge", Component: KnowledgeBasePage },
      { path: "/users", Component: UserManagementPage },
      { path: "/access-control", Component: AccessControlPage },
      { path: "/security-audit", Component: SecurityAuditPage },
      { path: "/settings", Component: SettingsPage },
    ],
  },
  { path: "*", Component: CatchAllRedirect },
]);
