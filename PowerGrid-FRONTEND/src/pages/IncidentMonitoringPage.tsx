import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { listIncidentsApi, updateIncidentStatusApi } from "../lib/incidentApi";
import { downloadBrandedPdf } from "../lib/pdfExport";
import type { Incident } from "../types/app";

const statusSteps = ["Reported", "Verified", "Assigned", "In Progress", "Resolved", "Closed"];

export function IncidentMonitoringPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const [nextStatus, setNextStatus] = useState<Incident["status"]>("Reported");
  const [reportScope, setReportScope] = useState<"selected" | "all">("all");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadError("");
        setLoading(true);
        const rows = await listIncidentsApi();
        if (mounted) {
          setIncidents(rows);
          if (rows[0]) {
            setSelectedId(rows[0].id);
            setNextStatus(rows[0].status);
          }
        }
      } catch (error) {
        if (mounted) setLoadError(error instanceof Error ? error.message : "Unable to load monitoring data.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      incidents.filter((item) => {
        const bySearch = [item.id, item.type, item.location].join(" ").toLowerCase().includes(search.toLowerCase());
        const byStatus = statusFilter === "all" || item.status === statusFilter;
        return bySearch && byStatus;
      }),
    [incidents, search, statusFilter],
  );

  const active = incidents.find((item) => item.id === selectedId) ?? incidents[0];
  const slaRows = incidents.slice(0, 6).map((incident, index) => {
    const responseTarget = 90;
    const resolutionTarget = 360;
    const base = 40 + index * 13;
    const responseActual = incident.status === "Resolved" || incident.status === "Closed" ? Math.min(base, 85) : base;
    const resolutionActual = incident.status === "Resolved" || incident.status === "Closed" ? Math.min(180 + index * 20, 350) : 220 + index * 30;
    return { id: incident.id, responseTarget, responseActual, resolutionTarget, resolutionActual };
  });

  const performanceRows = useMemo(() => {
    const tracked = incidents.filter((item) => item.assignedTo && item.assignedTo !== "Unassigned");
    const grouped = new Map<string, Incident[]>();
    for (const incident of tracked) {
      const key = incident.assignedTo;
      const existing = grouped.get(key) ?? [];
      existing.push(incident);
      grouped.set(key, existing);
    }
    return Array.from(grouped.entries())
      .map(([assignee, rows]) => {
        const total = rows.length;
        const resolved = rows.filter((item) => item.status === "Resolved" || item.status === "Closed").length;
        const active = rows.filter((item) => item.status !== "Resolved" && item.status !== "Closed").length;
        const avgAffectedCustomers = Math.round(rows.reduce((sum, item) => sum + item.affectedCustomers, 0) / total);
        const completionRate = Math.round((resolved / total) * 100);
        return { assignee, total, resolved, active, avgAffectedCustomers, completionRate };
      })
      .sort((a, b) => b.completionRate - a.completionRate);
  }, [incidents]);

  function generateOperationalReport() {
    const selected = incidents.find((item) => item.id === selectedId);
    const rows = reportScope === "selected" && selected ? [selected] : incidents;
    const reportLabel = reportScope === "selected" ? `Incident ${selected?.id ?? "N/A"}` : "All Incidents";
    const lines = [
      `Scope: ${reportLabel}`,
      `Generated at: ${new Date().toLocaleString()}`,
      `Total incidents in report: ${rows.length}`,
      "",
      ...rows.flatMap((incident) => [
        `${incident.id} | ${incident.type}`,
        `Location: ${incident.location}`,
        `District: ${incident.district} | Priority: ${incident.priority} | Status: ${incident.status}`,
        `Assigned to: ${incident.assignedTo} | Affected customers: ${incident.affectedCustomers}`,
        `Reported by: ${incident.reportedBy} (${incident.reporterEmail})`,
        "",
      ]),
    ];
    void downloadBrandedPdf("operational-report.pdf", "Operational Incident Report", lines, {
      reportSubtitle: "Incident monitoring and lifecycle status summary",
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Incident Monitoring & Tracking"
        subtitle="Lifecycle monitoring, status transitions, assignment visibility, and SLA control."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={reportScope}
              onChange={(event) => setReportScope(event.target.value as "selected" | "all")}
              className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              <option value="all">All incidents report</option>
              <option value="selected">Selected incident report</option>
            </select>
            <button onClick={generateOperationalReport} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
              Generate Operational Report
            </button>
          </div>
        }
      />

      <SurfaceCard title="Incident Operations Console">
        {loading ? <p className="mb-3 text-sm text-gray-600">Loading incidents...</p> : null}
        {loadError ? <p className="mb-3 text-sm font-medium text-red-600">{loadError}</p> : null}
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by ID, type, location..."
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
              />
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
              >
                <option value="all">All Statuses</option>
                {statusSteps.map((step) => (
                  <option key={step} value={step}>
                    {step}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              {filtered.map((incident) => (
                <button
                  key={incident.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(incident.id);
                    setNextStatus(incident.status);
                  }}
                  className={`w-full rounded-lg border p-4 text-left transition-colors ${
                    incident.id === active?.id ? "border-blue-300 bg-blue-50" : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-gray-900">{incident.id}</p>
                    <p className="text-xs text-gray-600">{incident.status}</p>
                  </div>
                  <p className="mt-1 text-sm text-gray-700">{incident.type}</p>
                  <p className="mt-1 text-xs text-gray-500">{incident.location}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-lg border border-gray-200 p-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Selected Incident</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">{active?.id ?? "N/A"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Current Status</p>
              <p className="mt-1 text-sm text-gray-900">{active?.status ?? "N/A"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-gray-500">Assigned Team</p>
              <p className="mt-1 text-sm text-gray-900">{active?.assignedTo ?? "N/A"}</p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Update Status</label>
              <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value as Incident["status"])} className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                {statusSteps.map((step) => (
                  <option key={step}>{step}</option>
                ))}
              </select>
              <textarea className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="Internal note..." />
              <button
                onClick={async () => {
                  if (!active) return;
                  try {
                    const updated = await updateIncidentStatusApi(active.id, nextStatus);
                    setIncidents((current) => current.map((item) => (item.id === updated.id ? updated : item)));
                    setLoadError("");
                  } catch (error) {
                    setLoadError(error instanceof Error ? error.message : "Unable to update incident status.");
                  }
                }}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Save Status Update
              </button>
            </div>
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard title="SLA Monitoring">
        <div className="space-y-3">
          {slaRows.map((row) => {
            const responseOk = row.responseActual <= row.responseTarget;
            const resolutionOk = row.resolutionActual <= row.resolutionTarget;
            return (
              <div key={row.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-gray-900">{row.id}</p>
                  <p
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      responseOk && resolutionOk ? "bg-blue-100 text-blue-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {responseOk && resolutionOk ? "Within SLA" : "SLA At Risk"}
                  </p>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-xs text-gray-500">
                      Response: {row.responseActual} / {row.responseTarget} min
                    </p>
                    <div className="mt-1 h-2 rounded-full bg-gray-200">
                      <div
                        className={`h-full rounded-full ${responseOk ? "bg-blue-500" : "bg-red-500"}`}
                        style={{ width: `${Math.min((row.responseActual / row.responseTarget) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">
                      Resolution: {row.resolutionActual} / {row.resolutionTarget} min
                    </p>
                    <div className="mt-1 h-2 rounded-full bg-gray-200">
                      <div
                        className={`h-full rounded-full ${resolutionOk ? "bg-blue-500" : "bg-red-500"}`}
                        style={{ width: `${Math.min((row.resolutionActual / row.resolutionTarget) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SurfaceCard>

      <SurfaceCard title="Team / Technician Performance">
        <div className="space-y-3">
          {performanceRows.map((row) => (
            <div key={row.assignee} className="rounded-lg border border-gray-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-gray-900">{row.assignee}</p>
                <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">{row.completionRate}% completion</span>
              </div>
              <p className="mt-1 text-sm text-gray-700">
                Total assigned: {row.total} · Resolved/Closed: {row.resolved} · Active: {row.active}
              </p>
              <p className="text-sm text-gray-600">Average customers affected: {row.avgAffectedCustomers}</p>
            </div>
          ))}
          {performanceRows.length === 0 ? <p className="text-sm text-gray-500">No assigned incident performance data available yet.</p> : null}
        </div>
      </SurfaceCard>
    </div>
  );
}
