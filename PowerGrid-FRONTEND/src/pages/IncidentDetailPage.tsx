import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { assignIncidentTeamApi, getIncidentApi, updateIncidentStatusApi } from "../lib/incidentApi";
import type { Incident } from "../types/app";

export function IncidentDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [status, setStatus] = useState<Incident["status"]>("Reported");
  const [teamName, setTeamName] = useState("");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"timeline" | "communications" | "attachments" | "notes">("timeline");

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!id) return;
      try {
        setLoading(true);
        setLoadError("");
        const item = await getIncidentApi(id);
        if (mounted) {
          setIncident(item);
          setStatus(item.status);
          setTeamName(item.assignedTo === "Unassigned" ? "" : item.assignedTo);
        }
      } catch (error) {
        if (mounted) setLoadError(error instanceof Error ? error.message : "Unable to load incident.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) return <p className="text-sm text-gray-600">Loading incident details...</p>;
  if (loadError) return <p className="text-sm font-medium text-red-600">{loadError}</p>;
  if (!incident) return <p className="text-sm text-gray-600">Incident not found.</p>;
  const timeline = [
    { time: incident.reportedTime, status: "Reported", note: "Incident created by reporter and logged in the system." },
    incident.assignedTo !== "Unassigned"
      ? { time: incident.reportedTime, status: "Assigned", note: `Assigned to ${incident.assignedTo}.` }
      : null,
    incident.status === "In Progress" || incident.status === "Resolved" || incident.status === "Closed"
      ? { time: incident.reportedTime, status: "In Progress", note: "Field response is underway." }
      : null,
    incident.status === "Resolved" || incident.status === "Closed"
      ? { time: incident.reportedTime, status: "Resolved", note: "Service restoration completed." }
      : null,
    incident.status === "Closed"
      ? { time: incident.reportedTime, status: "Closed", note: "Incident record closed after confirmation." }
      : null,
  ].filter(Boolean) as { time: string; status: string; note: string }[];

  return (
    <div className="space-y-6">
      <button className="text-sm font-medium text-blue-600" onClick={() => navigate("/incidents")}>
        ← Back to Incidents
      </button>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{incident.id}</h1>
          <p className="text-base text-gray-700">{incident.type}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={async () => {
              try {
                const updated = await updateIncidentStatusApi(incident.id, status);
                setIncident(updated);
                setActionError("");
              } catch (updateError) {
                setActionError(updateError instanceof Error ? updateError.message : "Unable to update status.");
              }
            }}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700"
          >
            Update Status
          </button>
          <button
            onClick={async () => {
              if (!teamName.trim()) return;
              try {
                const updated = await assignIncidentTeamApi(incident.id, teamName.trim());
                setIncident(updated);
                setActionError("");
              } catch (assignError) {
                setActionError(assignError instanceof Error ? assignError.message : "Unable to assign team.");
              }
            }}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Assign Team
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          {actionError ? <p className="text-sm font-medium text-red-600">{actionError}</p> : null}
          <SurfaceCard title="Incident Details">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">Location</p>
                <p className="text-sm font-medium text-gray-900">{incident.location}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">Reported Time</p>
                <p className="text-sm font-medium text-gray-900">{incident.reportedTime}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">Assigned Team</p>
                <p className="text-sm font-medium text-gray-900">{incident.assignedTo}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">Affected Customers</p>
                <p className="text-sm font-medium text-gray-900">{incident.affectedCustomers}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as Incident["status"])}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
              >
                {["Reported", "Verified", "Assigned", "In Progress", "Resolved", "Closed"].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <input
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
                placeholder="Assign team (e.g. Team Alpha)"
              />
            </div>
          </SurfaceCard>

          <SurfaceCard title="AI Classification & Analysis">
            <div className="space-y-3">
              <p className="text-sm text-gray-700">Confidence: 87%</p>
              <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                <div className="h-full w-[87%] bg-blue-500" />
              </div>
              <div className="rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                Recommendation: dispatch transformer testing equipment and verify weather impact.
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard
            title="Incident Activity"
            right={
              <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
                {(["timeline", "communications", "attachments", "notes"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTab(item)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium capitalize ${tab === item ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            }
          >
            {tab === "timeline" ? (
              <div className="space-y-3">
                {timeline.map((event) => (
                  <div key={`${event.time}-${event.status}`} className="rounded-lg border border-gray-200 p-4">
                    <p className="text-xs text-gray-500">{event.time}</p>
                    <p className="text-sm font-semibold text-gray-900">{event.status}</p>
                    <p className="text-sm text-gray-600">{event.note}</p>
                  </div>
                ))}
              </div>
            ) : tab === "communications" ? (
              <p className="text-sm text-gray-600">SMS and email communication logs for this incident.</p>
            ) : tab === "attachments" ? (
              <p className="text-sm text-gray-600">No attachments uploaded yet.</p>
            ) : (
              <textarea className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700" placeholder="Add internal notes..." />
            )}
          </SurfaceCard>
        </div>

        <div className="space-y-6">
          <SurfaceCard title="Contact Information">
            <div className="space-y-2 text-sm">
              <p className="text-gray-700">Reporter: {incident.reportedBy}</p>
              <p className="text-gray-700">Email: {incident.reporterEmail}</p>
              <p className="text-gray-700">District: {incident.district}</p>
            </div>
          </SurfaceCard>

          <SurfaceCard title="SLA Monitoring">
            <div className="space-y-4 text-sm">
              <div>
                <div className="flex justify-between text-gray-700">
                  <span>Response Time</span>
                  <span>40 / 90 min</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full w-[45%] bg-blue-500" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-gray-700">
                  <span>Resolution Time</span>
                  <span>3.5 / 6 hrs</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full w-[65%] bg-blue-500" />
                </div>
              </div>
            </div>
          </SurfaceCard>

          <Link to="/map" className="block rounded-lg border border-gray-300 px-4 py-3 text-center text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100">
            View Incident on Map
          </Link>
        </div>
      </div>
    </div>
  );
}
