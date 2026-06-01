import { useEffect, useState } from "react";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import { getSecurityAuditApi } from "../lib/adminApi";

function severityClass(severity: string) {
  if (severity === "high") return "bg-red-100 text-red-700";
  if (severity === "medium") return "bg-amber-100 text-amber-700";
  return "bg-gray-100 text-gray-700";
}

export function SecurityAuditPage() {
  const [filter, setFilter] = useState("all");
  const [logs, setLogs] = useState<{ id: string; timestamp: string; user: string; action: string; target: string; severity: string }[]>([]);
  const [anomalies, setAnomalies] = useState<{ title: string; description: string; level: string }[]>([]);
  const [controls, setControls] = useState<{ label: string; value: string }[]>([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getSecurityAuditApi();
        if (!mounted) return;
        setLogs(data.logs);
        setAnomalies(data.anomalies);
        setControls(data.controls);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load security audit data.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const visibleLogs = logs.filter((log) => filter === "all" || log.severity === filter);
  const logsPagination = usePagination(visibleLogs, 8, [filter]);
  const anomaliesPagination = usePagination(anomalies, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security & Audit"
        subtitle="Activity traceability, anomaly alerts, and compliance evidence for operational governance."
      />
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      {info ? <p className="text-sm font-medium text-blue-700">{info}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <SurfaceCard title="Audit Log Viewer">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
            >
              <option value="all">All Events</option>
              <option value="normal">Normal</option>
              <option value="medium">Medium Risk</option>
              <option value="high">High Risk</option>
            </select>
            <button
              onClick={() => {
                const blob = new Blob([JSON.stringify(visibleLogs, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "audit-trail.json";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700"
            >
              Export Audit Trail
            </button>
          </div>

          <div className="space-y-3">
            {logsPagination.paginatedItems.map((log) => (
              <div key={log.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-gray-900">{log.id}</p>
                  <p className={`rounded-md px-2 py-1 text-xs font-medium ${severityClass(log.severity)}`}>
                    {log.severity.toUpperCase()}
                  </p>
                </div>
                <p className="mt-1 text-sm text-gray-700">{log.action}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {log.timestamp} · {log.user} · {log.target}
                </p>
              </div>
            ))}
            <ListPagination
              page={logsPagination.page}
              totalPages={logsPagination.totalPages}
              totalItems={logsPagination.totalItems}
              pageSize={logsPagination.pageSize}
              onPageChange={logsPagination.setPage}
            />
          </div>
        </SurfaceCard>

        <SurfaceCard title="Anomaly Detection Alerts">
          <div className="space-y-3">
            {anomaliesPagination.paginatedItems.map((alert) => (
              <div key={alert.title} className="rounded-lg border border-gray-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-gray-900">{alert.title}</p>
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      alert.level === "High" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {alert.level}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-600">{alert.description}</p>
              </div>
            ))}
            <ListPagination
              page={anomaliesPagination.page}
              totalPages={anomaliesPagination.totalPages}
              totalItems={anomaliesPagination.totalItems}
              pageSize={anomaliesPagination.pageSize}
              onPageChange={anomaliesPagination.setPage}
            />
          </div>
          <button onClick={() => setInfo("Security incident review queue opened.")} className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
            Open Security Incident Review
          </button>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Data Protection & Retention Controls">
        <div className="grid gap-4 md:grid-cols-3">
          {controls.map((item) => (
            <div key={item.label} className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">{item.label}</p>
              <p className="mt-1 text-sm font-medium text-gray-900">{item.value}</p>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
