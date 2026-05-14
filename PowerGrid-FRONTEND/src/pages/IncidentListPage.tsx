import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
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

export function IncidentListPage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadError("");
        setLoading(true);
        const rows = await listIncidentsApi();
        if (mounted) setIncidents(rows);
      } catch (error) {
        if (mounted) setLoadError(error instanceof Error ? error.message : "Unable to load incidents.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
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
      const statusMatch = status === "all" || item.status === status;
      const priorityMatch = priority === "all" || item.priority === priority;
      return searchMatch && statusMatch && priorityMatch;
    });
  }, [incidents, priority, search, status, user]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={user?.role === "customer" ? "My Reports" : "Incident Management"}
        subtitle="Track reported incidents and monitor progress."
        actions={
          <Link to="/report" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            Report New Incident
          </Link>
        }
      />

      <SurfaceCard title="Filters & Search">
        <div className="grid gap-4 md:grid-cols-3">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search incidents"
            className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
          />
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
      </SurfaceCard>

      <SurfaceCard title={`All Incidents (${rows.length})`}>
        {loading ? <p className="text-sm text-gray-600">Loading incidents...</p> : null}
        {loadError ? <p className="mb-3 text-sm font-medium text-red-600">{loadError}</p> : null}
        <div className="space-y-3">
          {rows.map((incident) => (
            <Link key={incident.id} to={`/incidents/${incident.id}`} className="block rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-gray-900">{incident.id}</p>
                    <span className={`rounded-md px-2 py-1 text-xs font-medium ${pill(incident.priority)}`}>{incident.priority}</span>
                    <span className={`rounded-md px-2 py-1 text-xs font-medium ${pill(incident.status)}`}>{incident.status}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-gray-900">{incident.type}</p>
                  <p className="mt-1 text-sm text-gray-600">{incident.location}</p>
                </div>
                <div className="text-sm text-gray-500">
                  <p>Assigned: {incident.assignedTo}</p>
                  <p>Affected: {incident.affectedCustomers}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
