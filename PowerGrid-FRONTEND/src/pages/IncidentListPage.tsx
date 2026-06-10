import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";

const PAGE_SIZE = 8;
import { useAuth } from "../hooks/useAuth";
import { usePagination } from "../hooks/usePagination";
import { isAssignedToTeam } from "../lib/dashboardRoleConfig";
import { incidentDetailPath, incidentLabel } from "../lib/incidentPaths";
import { listIncidentsApi } from "../lib/incidentApi";
import { getMyTeamsApi } from "../lib/operationsApi";
import { downloadBrandedPdf } from "../lib/pdfExport";
import type { Incident } from "../types/app";

function pill(value: string) {
  if (value === "Critical") return "bg-red-100 text-red-800";
  if (value === "High") return "bg-orange-100 text-orange-800";
  if (value === "Medium") return "bg-yellow-100 text-yellow-800";
  if (value === "Resolved") return "bg-[#EAF3FC] text-gray-900";
  if (value === "In Progress") return "bg-[#EAF3FC] text-gray-900";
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
  const { user, hasPermission } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState<"all" | "pending" | "done">("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [page, setPage] = useState(1);
  const [teamNames, setTeamNames] = useState<string[]>([]);
  const [selectedReportIncidentId, setSelectedReportIncidentId] = useState("");
  const [exportingReport, setExportingReport] = useState(false);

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
    let mounted = true;
    if (!user || user.role !== "technician") {
      setTeamNames([]);
      return;
    }
    void getMyTeamsApi()
      .then((teams) => {
        if (mounted) setTeamNames(teams);
      })
      .catch(() => {
        if (mounted) setTeamNames([]);
      });
    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== "technician") return;
    const poller = window.setInterval(() => {
      loadIncidents(true);
    }, 15000);
    return () => {
      window.clearInterval(poller);
    };
  }, [user]);

  const rows = useMemo(() => {
    if (!user) return [];
    const base =
      user.role === "customer"
        ? incidents.filter((item) => item.reporterEmail === user.email)
        : user.role === "technician"
          ? incidents.filter((item) => isAssignedToTeam(item, teamNames))
          : incidents;

    return base.filter((item) => {
      const searchMatch = [item.referenceNumber, item.id, item.type, item.location].some((text) =>
        text.toLowerCase().includes(search.toLowerCase()),
      );
      const isDone = item.status === "Resolved" || item.status === "Closed";
      const progressMatch = progress === "all" || (progress === "done" ? isDone : !isDone);
      const statusMatch = status === "all" || item.status === status;
      const priorityMatch = priority === "all" || item.priority === priority;
      return searchMatch && progressMatch && statusMatch && priorityMatch;
    });
  }, [incidents, priority, progress, search, status, teamNames, user]);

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

  const technicianAlerts = useMemo(() => {
    if (!user || user.role !== "technician") return [];

    const now = Date.now();
    const assigned = incidents.filter((item) => isAssignedToTeam(item, teamNames));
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
            message: `Assignment alert: ${incident.referenceNumber} is assigned to you and awaiting status update.`,
          };
        }
        if (remainingMs <= 0 && incident.status !== "Resolved" && incident.status !== "Closed") {
          return {
            id: `${incident.id}-deadline-passed`,
            incidentId: incident.id,
            tone: "red" as const,
            message: `Deadline passed for ${incident.referenceNumber}. Update status immediately.`,
          };
        }
        if (remainingMinutes <= 60 && incident.status !== "Resolved" && incident.status !== "Closed") {
          return {
            id: `${incident.id}-deadline-soon`,
            incidentId: incident.id,
            tone: "amber" as const,
            message: `Timer alert: ${incident.referenceNumber} deadline in ${Math.max(0, remainingMinutes)} min.`,
          };
        }
        return null;
      })
      .filter((item): item is { id: string; incidentId: string; tone: "red" | "amber"; message: string } => Boolean(item));
  }, [incidents, teamNames, user]);
  const technicianAlertsPagination = usePagination(technicianAlerts, 6);

  const canGenerateOperationalReport = user?.role === "technician" && hasPermission("reports.operational.generate");

  return (
    <div className="space-y-6">
      <PageHeader
        title={user?.role === "customer" ? "My Reports" : "Incident Management"}
        subtitle="Track reported incidents and monitor progress."
        actions={
          user?.role === "customer" ? (
            <Link
              to="/dashboard"
              state={{ openReport: true }}
              className="rounded-lg bg-[#005BAA] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#003F7D]"
            >
              Report new incident
            </Link>
          ) : null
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
        {canGenerateOperationalReport ? (
          <div className="mt-4 rounded-lg border border-gray-100 bg-[#FFFFFF] p-3">
            <p className="text-xs font-semibold text-gray-900">Operational Report Export</p>
            <p className="mt-1 text-xs text-gray-600">
              Generate a report for one incident or all incidents assigned to your team.
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="flex min-w-[14rem] flex-col gap-1 text-xs text-gray-600">
                <span>Specific incident</span>
                <select
                  value={selectedReportIncidentId}
                  onChange={(event) => setSelectedReportIncidentId(event.target.value)}
                  className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700"
                >
                  <option value="">Select incident</option>
                  {rows.map((incident) => (
                    <option key={incident.id} value={incident.id}>
                      {incidentLabel(incident)} | {incident.type}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={exportingReport || !selectedReportIncidentId}
                onClick={async () => {
                  const target = rows.find((incident) => incident.id === selectedReportIncidentId);
                  if (!target) return;
                  try {
                    setExportingReport(true);
                    const label = incidentLabel(target);
                    await downloadBrandedPdf(
                      `operational-report-${label}.pdf`,
                      `Operational Report - ${label}`,
                      [
                        `Incident Reference: ${label}`,
                        `Type: ${target.type}`,
                        `Status: ${target.status}`,
                        `Priority: ${target.priority}`,
                        `Assigned Team: ${target.assignedTo}`,
                        `District: ${target.district}`,
                        `Location: ${target.location}`,
                        `Affected Customers: ${target.affectedCustomers}`,
                        `Reported By: ${target.reportedBy}`,
                        `Reported Time: ${target.reportedTime}`,
                        "",
                        "Generated for technician operational review.",
                      ],
                      { reportSubtitle: "Specific incident operational report" },
                    );
                  } catch (error) {
                    alert(error instanceof Error ? error.message : "Unable to export incident report.");
                  } finally {
                    setExportingReport(false);
                  }
                }}
                className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
              >
                {exportingReport ? "Exporting..." : "Export Selected (PDF)"}
              </button>
              <button
                type="button"
                disabled={exportingReport || rows.length === 0}
                onClick={async () => {
                  try {
                    setExportingReport(true);
                    await downloadBrandedPdf(
                      "operational-report-all-incidents.pdf",
                      "Operational Report - All Assigned Incidents",
                      [
                        `Total incidents: ${rows.length}`,
                        "",
                        ...rows.flatMap((incident) => [
                          `${incident.referenceNumber} | ${incident.type} | ${incident.status} | ${incident.priority}`,
                          `  Team: ${incident.assignedTo} | District: ${incident.district} | Affected: ${incident.affectedCustomers}`,
                          `  Location: ${incident.location}`,
                          `  Reported: ${incident.reportedTime}`,
                          "",
                        ]),
                      ],
                      { reportSubtitle: "All incidents assigned to technician team" },
                    );
                  } catch (error) {
                    alert(error instanceof Error ? error.message : "Unable to export operational report.");
                  } finally {
                    setExportingReport(false);
                  }
                }}
                className="h-9 rounded-lg bg-[#005BAA] px-3 text-xs font-semibold text-white hover:bg-[#003F7D] disabled:opacity-60"
              >
                {exportingReport ? "Exporting..." : "Export All Assigned (PDF)"}
              </button>
            </div>
          </div>
        ) : null}
      </SurfaceCard>

      <SurfaceCard title={`All incidents (${rows.length})`}>
        {loading ? <p className="text-sm text-gray-600">Loading incidents...</p> : null}
        {loadError ? <p className="mb-3 text-sm font-medium text-red-600">{loadError}</p> : null}
        {rows.length === 0 && !loading ? (
          <p className="rounded-2xl border border-dashed border-gray-200 bg-[#EAF3FC]/30 py-10 text-center text-sm text-gray-600">
            No incidents match your filters.
          </p>
        ) : (
          <>
            <div className="space-y-3">
              {paginatedRows.map((incident) => (
                <Link
                  key={incident.id}
                  to={incidentDetailPath(incident, user?.role)}
                  className="block rounded-2xl border border-gray-100/80 bg-gradient-to-r from-white to-[#f8fbff] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-gray-200 hover:shadow-md"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-gray-900">{incidentLabel(incident)}</p>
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
                    <div className="rounded-xl bg-white/80 px-3 py-2 text-[12px] text-gray-600 ring-1 ring-gray-200/80">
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

      {user?.role === "technician" ? (
        <SurfaceCard title={`Technician Alerts (${technicianAlerts.length})`} subtitle="Assignment and deadline timer notifications">
          <p className="mb-2 text-xs text-gray-500">
            Auto-refresh every 15s{lastSync ? ` | Last synced ${lastSync.toLocaleTimeString()}` : ""}.
          </p>
          <div className="space-y-2">
            {technicianAlertsPagination.paginatedItems.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-lg border p-3 text-sm ${
                  alert.tone === "red" ? "border-gray-200 bg-red-50 text-red-700" : "border-amber-200 bg-amber-50 text-amber-700"
                }`}
              >
                {alert.message}{" "}
                <Link to={`/incidents/${alert.incidentId}`} className="font-semibold underline underline-offset-2">
                  Open Incident
                </Link>
              </div>
            ))}
            <ListPagination
              page={technicianAlertsPagination.page}
              totalPages={technicianAlertsPagination.totalPages}
              totalItems={technicianAlertsPagination.totalItems}
              pageSize={technicianAlertsPagination.pageSize}
              onPageChange={technicianAlertsPagination.setPage}
            />
            {technicianAlerts.length === 0 ? <p className="text-sm text-gray-600">No active assignment or timer alerts.</p> : null}
          </div>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
