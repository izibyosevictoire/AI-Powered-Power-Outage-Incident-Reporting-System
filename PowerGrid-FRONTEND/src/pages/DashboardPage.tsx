import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { motion } from "framer-motion";
import { AlertTriangle, Bell, CheckCircle2, FileText, PlusCircle, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CustomerDashboardView } from "../components/dashboard/CustomerDashboardView";
import { PageHeader } from "../components/common/PageHeader";
import {
  LandingCard,
  LandingIconBadge,
  LandingSectionHeading,
  landingButtonOutlineClass,
} from "../components/landing/LandingCard";
import { ReportIncidentDialog } from "../components/incidents/ReportIncidentDialog";
import { useAuth } from "../hooks/useAuth";
import {
  dashboardCopyForRole,
  incidentsForRole,
  notificationsForRole,
  quickActionsForRole,
  sortIncidentsForDashboard,
  statsForRole,
} from "../lib/dashboardRoleConfig";
import { listIncidentsApi } from "../lib/incidentApi";
import type { StatCardItem } from "../types/app";

type IconTone = "blue" | "orange" | "teal";

function statMeta(item: StatCardItem): { Icon: LucideIcon; tone: IconTone } {
  if (item.tone === "red" || item.tone === "orange") return { Icon: AlertTriangle, tone: "orange" };
  if (item.tone === "green") return { Icon: CheckCircle2, tone: "teal" };
  if (item.tone === "purple") return { Icon: Sparkles, tone: "teal" };
  return { Icon: FileText, tone: "blue" };
}

function statusPill(value: string) {
  if (value === "Critical" || value === "High") return "bg-[#FFF4ED] text-[#EA580C]";
  if (value === "Resolved" || value === "Closed") return "bg-[#ECFDF5] text-[#059669]";
  if (value === "In Progress") return "bg-[#E8F4FD] text-[#005BAA]";
  return "bg-gray-100 text-gray-700";
}

export function DashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Awaited<ReturnType<typeof listIncidentsApi>>>([]);
  const [loadError, setLoadError] = useState("");
  const [reportOpen, setReportOpen] = useState(false);

  const loadIncidents = useCallback(async () => {
    try {
      const rows = await listIncidentsApi();
      setIncidents(rows);
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load dashboard data.");
    }
  }, []);

  useEffect(() => {
    void loadIncidents();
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
    return {
      copy,
      greeting: copy.greeting(user.name.split(" ")[0] ?? user.name),
      stats: statsForRole(incidents, user),
      incidents: sortIncidentsForDashboard(incidentsForRole(incidents, user), user.role),
      notifications: notificationsForRole(incidents, user),
      quickActions: quickActionsForRole(user.role),
      canReport: user.role === "customer" || user.role === "staff",
    };
  }, [incidents, user]);

  if (!user || !roleView) return null;

  if (user.role === "customer") {
    return (
      <div className="space-y-4">
        <PageHeader
          title={roleView.greeting}
          subtitle={roleView.copy.subtitle}
          actions={
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#005BAA] px-3 py-1.5 text-xs font-semibold text-white sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <PlusCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Report
            </button>
          }
        />
        <CustomerDashboardView
          stats={roleView.stats}
          incidents={roleView.incidents}
          notifications={roleView.notifications}
          incidentsEmpty={roleView.copy.incidentsEmpty}
          notificationsEmpty={roleView.copy.notificationsEmpty}
          loadError={loadError}
          onReportClick={() => setReportOpen(true)}
        />
        <ReportIncidentDialog open={reportOpen} onOpenChange={setReportOpen} onSubmitted={() => void loadIncidents()} />
      </div>
    );
  }

  const { copy, greeting, stats, incidents: scopedIncidents, notifications, quickActions, canReport } = roleView;

  return (
    <div className="space-y-10">
      <PageHeader
        title={greeting}
        subtitle={copy.subtitle}
        actions={
          canReport ? (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#005BAA] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#003F7D]"
            >
              <PlusCircle className="h-4 w-4" />
              Report incident
            </button>
          ) : null
        }
      />

      <section>
        <LandingSectionHeading eyebrow="Overview" title="Operations snapshot" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((item) => {
            const { Icon, tone } = statMeta(item);
            return (
              <motion.div key={item.title} whileHover={{ y: -4 }}>
                <LandingCard>
                  <LandingIconBadge icon={Icon} tone={tone} />
                  <p className="text-sm font-medium text-[#005BAA]">{item.title}</p>
                  <p className="mt-1 text-3xl font-bold text-[#003F7D]">{item.value}</p>
                  <p className="mt-2 text-sm text-gray-600">{item.hint}</p>
                </LandingCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {quickActions.length > 0 ? (
        <section>
          <LandingSectionHeading eyebrow="Shortcuts" title="Quick actions" centered />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {quickActions.map((action) => (
              <motion.div key={action.to} whileHover={{ y: -4 }}>
                <Link to={action.to} className="block h-full">
                  <LandingCard className="h-full">
                    <LandingIconBadge icon={FileText} tone="blue" />
                    <h3 className="text-lg font-semibold text-gray-900">{action.label}</h3>
                    <p className="mt-2 text-sm text-gray-600">Open this section.</p>
                  </LandingCard>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <LandingSectionHeading eyebrow="Queue" title={copy.incidentsTitle} />
          {loadError ? <p className="mb-4 text-sm text-red-600">{loadError}</p> : null}
          <div className="grid gap-5">
            {scopedIncidents.slice(0, 5).map((incident) => (
              <motion.div key={incident.id} whileHover={{ y: -4 }}>
                <Link to={`/incidents/${incident.id}`} className="block">
                  <LandingCard>
                    <h3 className="text-lg font-semibold text-gray-900">{incident.id}</h3>
                    <p className="mt-1 text-sm text-[#005BAA]">{incident.type}</p>
                    <p className="mt-2 text-sm text-gray-600">{incident.location}</p>
                    <div className="mt-3 flex gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusPill(incident.priority)}`}>
                        {incident.priority}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusPill(incident.status)}`}>
                        {incident.status}
                      </span>
                    </div>
                  </LandingCard>
                </Link>
              </motion.div>
            ))}
          </div>
          <Link to="/incidents" className={`${landingButtonOutlineClass} mt-5 inline-flex max-w-xs`}>
            View all
          </Link>
        </section>

        <section>
          <LandingSectionHeading eyebrow="Alerts" title={copy.notificationsTitle} />
          <div className="grid gap-5">
            {notifications.length === 0 ? (
              <LandingCard hover={false}>
                <LandingIconBadge icon={Bell} tone="teal" />
                <p className="text-sm text-gray-600">{copy.notificationsEmpty}</p>
              </LandingCard>
            ) : (
              notifications.map((item) => (
                <motion.div key={item.id} whileHover={{ y: -4 }}>
                  <LandingCard hover={false}>
                    <h3 className="font-semibold text-gray-900">{item.title}</h3>
                    <p className="mt-2 text-sm text-gray-600">{item.message}</p>
                  </LandingCard>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </div>

      <ReportIncidentDialog open={reportOpen} onOpenChange={setReportOpen} onSubmitted={() => void loadIncidents()} />
    </div>
  );
}
