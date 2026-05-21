import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { NAV_ITEMS } from "../data/mockData";
import { useAuth } from "../hooks/useAuth";
import { listIncidentsApi } from "../lib/incidentApi";
import type { Incident, StatCardItem } from "../types/app";

function badgeClass(value: string) {
  if (value === "Critical") return "bg-red-100 text-red-800";
  if (value === "High") return "bg-orange-100 text-orange-800";
  if (value === "Medium") return "bg-yellow-100 text-yellow-800";
  if (value === "Resolved") return "bg-blue-100 text-blue-800";
  if (value === "In Progress") return "bg-blue-100 text-blue-800";
  return "bg-gray-100 text-gray-700";
}

export function DashboardPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const rows = await listIncidentsApi();
        if (mounted) {
          setIncidents(rows);
          setLoadError("");
        }
      } catch (error) {
        if (mounted) setLoadError(error instanceof Error ? error.message : "Unable to load dashboard incidents.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (!user) return null;

  const stats = useMemo<StatCardItem[]>(() => {
    const active = incidents.filter((incident) => incident.status !== "Resolved" && incident.status !== "Closed").length;
    const resolved = incidents.filter((incident) => incident.status === "Resolved" || incident.status === "Closed").length;
    const highPriority = incidents.filter((incident) => incident.priority === "High" || incident.priority === "Critical").length;
    const mine = incidents.filter((incident) => incident.reporterEmail === user.email).length;
    return [
      { title: "Active Outages", value: String(active), hint: "Open incidents", tone: "red" },
      { title: "Resolved Incidents", value: String(resolved), hint: "Completed lifecycle", tone: "green" },
      { title: "High Priority", value: String(highPriority), hint: "Requires urgent action", tone: "orange" },
      { title: user.role === "customer" ? "My Reports" : "Total Incidents", value: String(user.role === "customer" ? mine : incidents.length), hint: "Current records", tone: "blue" },
    ];
  }, [incidents, user.email, user.role]);
  const notifications = useMemo(() => {
    const high = incidents.find((incident) => incident.priority === "Critical" || incident.priority === "High");
    const inProgress = incidents.find((incident) => incident.status === "In Progress");
    const assigned = incidents.find((incident) => incident.status === "Assigned");
    return [
      high ? { title: "High outage priority", message: `${high.id} requires immediate attention in ${high.district}.` } : null,
      inProgress ? { title: "Field work in progress", message: `${inProgress.id} is actively being worked on by ${inProgress.assignedTo}.` } : null,
      assigned ? { title: "Team dispatch update", message: `${assigned.assignedTo} assigned to ${assigned.id}.` } : null,
    ].filter(Boolean) as { title: string; message: string }[];
  }, [incidents]);
  const quickActions = useMemo(
    () =>
      [
        { label: "Report Incident", to: "/report" },
        { label: "View Incidents", to: "/incidents" },
        { label: "Outage Map", to: "/map" },
        { label: "Analytics", to: "/analytics" },
      ].filter((action) => NAV_ITEMS.find((item) => item.path === action.to)?.roles.includes(user.role)),
    [user.role],
  );
  const greeting = `Welcome back, ${user.name.split(" ")[0]}`;

  return (
    <div className="space-y-6">
      <PageHeader title={greeting} subtitle="Here is the live overview of power service operations." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <StatCard key={item.title} item={item} />
        ))}
      </div>

      <SurfaceCard title="Quick Actions" subtitle="Frequently used operational tasks">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {quickActions.map((action) => (
            <Link key={action.label} to={action.to} className="flex h-24 items-center justify-center rounded-lg border border-blue-100 bg-white p-4 text-center text-sm font-medium text-[#005BAA] transition-colors hover:bg-blue-50">
              {action.label}
            </Link>
          ))}
        </div>
      </SurfaceCard>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <SurfaceCard title="Recent Incidents" right={<Link to="/incidents" className="text-sm font-medium text-[#005BAA]">View All</Link>}>
          {loadError ? <p className="mb-3 text-sm font-medium text-red-600">{loadError}</p> : null}
          <div className="space-y-3">
            {incidents.slice(0, 4).map((incident) => (
              <Link key={incident.id} to={`/incidents/${incident.id}`} className="block rounded-lg border border-blue-100 p-4 transition-colors hover:bg-blue-50">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-[#003F7D]">{incident.id}</p>
                  <span className={`rounded-md px-2 py-1 text-xs font-medium ${badgeClass(incident.priority)}`}>{incident.priority}</span>
                  <span className={`rounded-md px-2 py-1 text-xs font-medium ${badgeClass(incident.status)}`}>{incident.status}</span>
                </div>
                <p className="mt-1 text-sm text-[#005BAA]">{incident.type}</p>
                <p className="mt-1 text-xs text-gray-500">{incident.location}</p>
              </Link>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Notifications">
          <div className="space-y-4">
            {notifications.map((item) => (
              <article key={item.title} className="border-b border-blue-100 pb-3 last:border-none">
                <p className="text-sm font-semibold text-[#003F7D]">{item.title}</p>
                <p className="mt-1 text-sm text-gray-600">{item.message}</p>
              </article>
            ))}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
