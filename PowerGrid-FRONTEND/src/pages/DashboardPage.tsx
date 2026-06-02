import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { PlusCircle } from "lucide-react";
import { PersonalDashboardView } from "../components/dashboard/PersonalDashboardView";
import { PageHeader } from "../components/common/PageHeader";
import { ReportIncidentDialog } from "../components/incidents/ReportIncidentDialog";
import { useAuth } from "../hooks/useAuth";
import {
  dashboardCopyForRole,
  incidentsForRole,
  quickActionsForRole,
  sortIncidentsForDashboard,
  statsForRole,
  summaryLineForRole,
} from "../lib/dashboardRoleConfig";
import { fetchAppNotifications } from "../lib/appNotifications";
import { listIncidentsApi } from "../lib/incidentApi";
import { getMyTeamsApi } from "../lib/operationsApi";
import type { DashboardNotification } from "../lib/dashboardRoleConfig";

const REFRESH_MS = 30_000;

export function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Awaited<ReturnType<typeof listIncidentsApi>>>([]);
  const [notifications, setNotifications] = useState<DashboardNotification[]>([]);
  const [teamNames, setTeamNames] = useState<string[]>([]);
  const [loadError, setLoadError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const loadIncidents = useCallback(
    async (silent = false) => {
      if (!user) return;
      try {
        const rows = await listIncidentsApi();
        setIncidents(rows);
        if (user.role === "technician") {
          try {
            setTeamNames(await getMyTeamsApi());
          } catch {
            setTeamNames([]);
          }
        } else {
          setTeamNames([]);
        }
        try {
          setNotifications(await fetchAppNotifications(user, rows));
        } catch {
          setNotifications([]);
        }
        setLastUpdated(new Date());
        if (!silent) setLoadError("");
      } catch (error) {
        if (!silent) setLoadError(error instanceof Error ? error.message : "Unable to load dashboard data.");
      }
    },
    [user],
  );

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  useEffect(() => {
    const poller = window.setInterval(() => void loadIncidents(true), REFRESH_MS);
    return () => window.clearInterval(poller);
  }, [loadIncidents]);

  useEffect(() => {
    const state = location.state as { openReport?: boolean } | null;
    if (!state?.openReport) return;
    setReportOpen(true);
    navigate("/dashboard", { replace: true, state: {} });
  }, [location.state, navigate]);

  const roleView = useMemo(() => {
    if (!user) return null;
    const copy = dashboardCopyForRole(user.role);
    const scoped = incidentsForRole(incidents, user, teamNames);
    return {
      copy,
      greeting: copy.greeting(user.name.split(" ")[0] ?? user.name),
      summaryLine: summaryLineForRole(incidents, user, teamNames),
      stats: statsForRole(incidents, user, teamNames),
      incidents: sortIncidentsForDashboard(scoped, user.role),
      quickActions: quickActionsForRole(user.role, user.permissions),
      canReport: user.role === "customer" && hasPermission("incident.create_with_evidence"),
    };
  }, [incidents, teamNames, user]);

  if (!user || !roleView) return null;

  const { copy, greeting, summaryLine, stats, incidents: scopedIncidents, quickActions, canReport } = roleView;

  return (
    <div className="space-y-4">
      <PageHeader
        title={greeting}
        subtitle={copy.subtitle}
        actions={
          canReport ? (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#005BAA] px-3 py-1.5 text-xs font-semibold text-white sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <PlusCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Report
            </button>
          ) : null
        }
      />

      <PersonalDashboardView
        user={user}
        summaryLine={summaryLine}
        stats={stats}
        incidents={scopedIncidents}
        notifications={notifications}
        incidentsTitle={copy.incidentsTitle}
        incidentsEmpty={copy.incidentsEmpty}
        notificationsTitle={copy.notificationsTitle}
        notificationsEmpty={copy.notificationsEmpty}
        quickActions={quickActions}
        loadError={loadError}
        canReport={canReport}
        onReportClick={() => setReportOpen(true)}
        lastUpdated={lastUpdated}
      />

      <ReportIncidentDialog open={reportOpen} onOpenChange={setReportOpen} onSubmitted={() => void loadIncidents()} />
    </div>
  );
}
