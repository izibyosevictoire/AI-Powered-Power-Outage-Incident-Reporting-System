import { Navigate, createBrowserRouter, useLocation } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { NAV_ITEMS } from "../data/mockData";
import { useAuth } from "../hooks/useAuth";
import type { UserRole } from "../types/app";
import { AccessControlPage } from "../pages/AccessControlPage";
import { AIClassificationPage } from "../pages/AIClassificationPage";
import { AnalyticsPage } from "../pages/AnalyticsPage";
import { CommunicationsPage } from "../pages/CommunicationsPage";
import { DashboardPage } from "../pages/DashboardPage";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { IncidentDetailPage } from "../pages/IncidentDetailPage";
import { IncidentListPage } from "../pages/IncidentListPage";
import { IncidentMonitoringPage } from "../pages/IncidentMonitoringPage";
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
import { RootCauseAnalysisPage } from "../pages/RootCauseAnalysisPage";
import { SecurityAuditPage } from "../pages/SecurityAuditPage";
import { SettingsPage } from "../pages/SettingsPage";
import { UserManagementPage } from "../pages/UserManagementPage";

function ProtectedLayout() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const role = user?.role as UserRole | undefined;
  if (!role) return <Navigate to="/login" replace />;

  const fallbackItem = NAV_ITEMS.find((item) => item.roles.includes(role));
  const fallbackPath = fallbackItem?.path ?? "/dashboard";
  const normalizedPath = location.pathname.startsWith("/incidents/") ? "/incidents" : location.pathname;
  const currentItem = NAV_ITEMS.find((item) => item.path === normalizedPath);
  if (currentItem && !currentItem.roles.includes(role)) {
    return <Navigate to={fallbackPath} replace />;
  }

  return <AppShell />;
}

export const router = createBrowserRouter([
  { path: "/", Component: LandingPage },
  { path: "/login", Component: LoginPage },
  { path: "/forgot-password", Component: ForgotPasswordPage },
  { path: "/register", Component: RegisterPage },
  {
    Component: ProtectedLayout,
    children: [
      { path: "/dashboard", Component: DashboardPage },
      { path: "/report", Component: ReportIncidentPage },
      { path: "/incidents", Component: IncidentListPage },
      { path: "/incidents/:id", Component: IncidentDetailPage },
      { path: "/map", Component: OutageMapPage },
      { path: "/classification", Component: AIClassificationPage },
      { path: "/monitoring", Component: IncidentMonitoringPage },
      { path: "/reports", Component: ReportsPage },
      { path: "/analytics", Component: AnalyticsPage },
      { path: "/predictive", Component: PredictiveAnalyticsPage },
      { path: "/rca", Component: RootCauseAnalysisPage },
      { path: "/resources", Component: ResourcesPage },
      { path: "/communications", Component: CommunicationsPage },
      { path: "/knowledge", Component: KnowledgeBasePage },
      { path: "/users", Component: UserManagementPage },
      { path: "/access-control", Component: AccessControlPage },
      { path: "/security-audit", Component: SecurityAuditPage },
      { path: "/settings", Component: SettingsPage },
    ],
  },
  { path: "*", Component: NotFoundPage },
]);