import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";

const PAGE_SIZE = 8;
import { useAuth } from "../hooks/useAuth";
import { listIncidentsApi } from "../lib/incidentApi";
import type { Incident } from "../types/app";

function pill(value: string) {
  if (value === "Critical") return "bg-red-100 text-red-800";
  if (value === "High") return "bg-orange-100 text-orange-800";
  if (value === "Medium") return "bg-yellow-100 text-yellow-800";
  if (value === "Resolved") return "bg-blue-100 text-blue-800";
  if (value === "In Progress") return "bg-blue-100 text-blue-800";
  if (value === "Assigned") return "bg-purple-100 text-purple-800";
  return "bg-gray-100 text-gray-700";
}

function resolveSlaHours(priority: Incident["priority"]) {
  if (priority === "Critical") return 2;
  if (priority === "High") return 4;
  if (priority === "Medium") return 6;
  return 8;
}

export function IncidentListPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState<"all" | "pending" | "done">("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "denied",
  );
  const [page, setPage] = useState(1);
  const [popupAlerts, setPopupAlerts] = useState<{ id: string; message: string; incidentId: string; tone: "red" | "amber" }[]>([]);
  const notifiedAlertKeysRef = useRef<Set<string>>(new Set());
  const popupTimersRef = useRef<Map<string, number>>(new Map());

  async function loadIncidents(silent = false) {
    try {
      if (!silent) {
        setLoadError("");
        setLoading(true);
      }
      const rows = await listIncidentsApi();
      setIncidents(rows);
      setLastSync(new Date());
      if (!silent) setLoadError("");
    } catch (error) {
      if (!silent) setLoadError(error instanceof Error ? error.message : "Unable to load incidents.");
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadIncidents();
  }, []);

  useEffect(() => {
    if (!user || user.role !== "staff") return;
    const poller = window.setInterval(() => {
      loadIncidents(true);
    }, 15000);
    return () => {
      window.clearInterval(poller);
    };
  }, [user]);

  useEffect(() => {
    return () => {
      popupTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      popupTimersRef.current.clear();
    };
  }, []);

  const rows = useMemo(() => {
    if (!user) return [];
    const base =
      user.role === "customer"
        ? incidents.filter((item) => item.reporterEmail === user.email)
        : user.role === "staff"
          ? incidents.filter((item) => item.assignedTo === user.name || item.assignedTo === "Unassigned")
          : incidents;

    return base.filter((item) => {
      const searchMatch = [item.id, item.type, item.location].some((text) =>
        text.toLowerCase().includes(search.toLowerCase()),
      );
      const isDone = item.status === "Resolved" || item.status === "Closed";
      const progressMatch = progress === "all" || (progress === "done" ? isDone : !isDone);
      const statusMatch = status === "all" || item.status === status;
      const priorityMatch = priority === "all" || item.priority === priority;
      return searchMatch && progressMatch && statusMatch && priorityMatch;
    });
  }, [incidents, priority, progress, search, status, user]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  }, [page, rows]);

  useEffect(() => {
    setPage(1);
  }, [search, progress, status, priority]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const summaryCounts = useMemo(() => {
    if (!user) return { total: 0, pending: 0, done: 0 };
    const base =
      user.role === "customer"
        ? incidents.filter((item) => item.reporterEmail === user.email)
        : user.role === "staff"
          ? incidents.filter((item) => item.assignedTo === user.name || item.assignedTo === "Unassigned")
          : incidents;
    const done = base.filter((item) => item.status === "Resolved" || item.status === "Closed").length;
    return { total: base.length, done, pending: base.length - done };
  }, [incidents, user]);

  const technicianAlerts = useMemo(() => {
    if (!user || user.role !== "staff") return [];

    const now = Date.now();
    const assigned = incidents.filter((item) => item.assignedTo === user.name);
    return assigned
      .map((incident) => {
        const reportedAt = new Date(incident.reportedTime).getTime();
        if (Number.isNaN(reportedAt)) return null;

        const deadlineAt = reportedAt + resolveSlaHours(incident.priority) * 60 * 60 * 1000;
        const remainingMs = deadlineAt - now;
        const remainingMinutes = Math.round(remainingMs / 60000);

        if (incident.status === "Assigned") {
          return {
            id: `${incident.id}-assignment`,
            incidentId: incident.id,
            tone: "amber" as const,
            message: `Assignment alert: ${incident.id} is assigned to you and awaiting status update.`,
          };
        }
        if (remainingMs <= 0 && incident.status !== "Resolved" && incident.status !== "Closed") {
          return {
            id: `${incident.id}-deadline-passed`,
            incidentId: incident.id,
            tone: "red" as const,
            message: `Deadline passed for ${incident.id}. Update status immediately.`,
          };
        }
        if (remainingMinutes <= 60 && incident.status !== "Resolved" && incident.status !== "Closed") {
          return {
            id: `${incident.id}-deadline-soon`,
            incidentId: incident.id,
            tone: "amber" as const,
            message: `Timer alert: ${incident.id} deadline in ${Math.max(0, remainingMinutes)} min.`,
          };
        }
        return null;
      })
      .filter((item): item is { id: string; incidentId: string; tone: "red" | "amber"; message: string } => Boolean(item));
  }, [incidents, user]);

  useEffect(() => {
    if (!user || user.role !== "staff") return;

    technicianAlerts.forEach((alert) => {
      if (notifiedAlertKeysRef.current.has(alert.id)) return;
      notifiedAlertKeysRef.current.add(alert.id);

      setPopupAlerts((current) => {
        const next = [{ id: alert.id, message: alert.message, incidentId: alert.incidentId, tone: alert.tone }, ...current];
        return next.slice(0, 4);
      });

      const timerId = window.setTimeout(() => {
        setPopupAlerts((current) => current.filter((item) => item.id !== alert.id));
        popupTimersRef.current.delete(alert.id);
      }, 10000);
      popupTimersRef.current.set(alert.id, timerId);

      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        new Notification("Technician Alert", {
          body: alert.message,
          tag: alert.id,
        });
      }
    });
  }, [technicianAlerts, user]);

  async function enableNotificationPopups() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={user?.role === "customer" ? "My Reports" : "Incident Management"}
        subtitle="Track reported incidents and monitor progress."
        actions={
          <div className="flex items-center gap-2">
            {user?.role === "staff" ? (
              <button
                onClick={enableNotificationPopups}
                className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700"
              >
                {notificationPermission === "granted" ? "Popup Alerts Enabled" : "Enable Popup Alerts"}
              </button>
            ) : null}
            <Link
              to="/dashboard"
              state={{ openReport: true }}
              className="rounded-lg bg-[#005BAA] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#003F7D]"
            >
              Report new incident
            </Link>
          </div>
        }
      />

      <SurfaceCard title="Filters & Search">
        <div className="grid gap-4 md:grid-cols-4">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search incidents"
            className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
          />
          <select value={progress} onChange={(event) => setProgress(event.target.value as "all" | "pending" | "done")} className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700">
            <option value="all">All Progress</option>
            <option value="pending">Pending</option>
            <option value="done">Done</option>
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700">
            <option value="all">All Statuses</option>
            <option value="Reported">Reported</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
          <select value={priority} onChange={(event) => setPriority(event.target.value)} className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700">
            <option value="all">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-700">Total: {summaryCounts.total}</span>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-700">Pending: {summaryCounts.pending}</span>
          <span className="rounded-full bg-blue-100 px-2.5 py-1 text-blue-700">Done: {summaryCounts.done}</span>
        </div>
      </SurfaceCard>

      <SurfaceCard title={`All incidents (${rows.length})`}>
        {loading ? <p className="text-sm text-gray-600">Loading incidents...</p> : null}
        {loadError ? <p className="mb-3 text-sm font-medium text-red-600">{loadError}</p> : null}
        {rows.length === 0 && !loading ? (
          <p className="rounded-2xl border border-dashed border-blue-200 bg-blue-50/30 py-10 text-center text-sm text-gray-600">
            No incidents match your filters.
          </p>
        ) : (
          <>
            <div className="space-y-3">
              {paginatedRows.map((incident) => (
                <Link
                  key={incident.id}
                  to={`/incidents/${incident.id}`}
                  className="block rounded-2xl border border-blue-100/80 bg-gradient-to-r from-white to-[#f8fbff] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-[#003F7D]">{incident.id}</p>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${pill(incident.priority)}`}>
                          {incident.priority}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${pill(incident.status)}`}>
                          {incident.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-[#005BAA]">{incident.type}</p>
                      <p className="mt-1 text-sm text-gray-600">{incident.location}</p>
                    </div>
                    <div className="rounded-xl bg-white/80 px-3 py-2 text-[12px] text-gray-600 ring-1 ring-blue-100/80">
                      <p>
                        <span className="font-medium text-gray-700">Assigned:</span> {incident.assignedTo}
                      </p>
                      <p className="mt-0.5">
                        <span className="font-medium text-gray-700">Affected:</span> {incident.affectedCustomers}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <ListPagination
              page={page}
              totalPages={totalPages}
              totalItems={rows.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              className="mt-4"
            />
          </>
        )}
      </SurfaceCard>

      {user?.role === "staff" ? (
        <SurfaceCard title={`Technician Alerts (${technicianAlerts.length})`} subtitle="Assignment and deadline timer notifications">
          <p className="mb-2 text-xs text-gray-500">
            Auto-refresh every 15s{lastSync ? ` · Last synced ${lastSync.toLocaleTimeString()}` : ""}.
          </p>
          <div className="space-y-2">
            {technicianAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-lg border p-3 text-sm ${
                  alert.tone === "red" ? "border-red-200 bg-red-50 text-red-700" : "border-amber-200 bg-amber-50 text-amber-700"
                }`}
              >
                {alert.message}{" "}
                <Link to={`/incidents/${alert.incidentId}`} className="font-semibold underline underline-offset-2">
                  Open Incident
                </Link>
              </div>
            ))}
            {technicianAlerts.length === 0 ? <p className="text-sm text-gray-600">No active assignment or timer alerts.</p> : null}
          </div>
        </SurfaceCard>
      ) : null}

      {user?.role === "staff" && popupAlerts.length > 0 ? (
        <div className="fixed right-4 top-20 z-50 space-y-2">
          {popupAlerts.map((popup) => (
            <div
              key={popup.id}
              className={`w-80 rounded-lg border p-3 text-sm shadow-lg ${
                popup.tone === "red" ? "border-red-200 bg-red-50 text-red-700" : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{popup.message}</p>
                <button
                  onClick={() => setPopupAlerts((current) => current.filter((item) => item.id !== popup.id))}
                  className="text-xs font-semibold underline underline-offset-2"
                >
                  Close
                </button>
              </div>
              <Link to={`/incidents/${popup.incidentId}`} className="mt-2 inline-block text-xs font-semibold underline underline-offset-2">
                Open Incident
              </Link>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
