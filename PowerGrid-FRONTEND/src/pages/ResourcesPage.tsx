import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { getResourcesApi } from "../lib/operationsApi";
import { listIncidentsApi } from "../lib/incidentApi";

function statusColor(status: string) {
  if (status === "Available") return "bg-blue-100 text-blue-700";
  if (status === "Maintenance") return "bg-amber-100 text-amber-700";
  return "bg-indigo-100 text-indigo-700";
}

function priorityTone(priority: string) {
  if (priority === "Critical") return "bg-red-100 text-red-700";
  if (priority === "High") return "bg-orange-100 text-orange-700";
  return "bg-blue-100 text-blue-700";
}

export function ResourcesPage() {
  const [teams, setTeams] = useState<{ name: string; lead: string; status: string; location: string; workload: number; etaMinutes: number; busy: boolean }[]>([]);
  const [vehicles, setVehicles] = useState<{ name: string; status: string; location: string; utilization: number }[]>([]);
  const [pendingIncidents, setPendingIncidents] = useState<{ id: string; type: string; area: string; priority: string; affectedCustomers: number }[]>([]);
  const [incidentId, setIncidentId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [vehicleName, setVehicleName] = useState("");
  const [dispatchHistory, setDispatchHistory] = useState<{ id: string; incident: string; team: string; eta: string; time: string; status: string }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [resources, incidents] = await Promise.all([getResourcesApi(), listIncidentsApi()]);
        if (!mounted) return;
        setTeams(resources.teams);
        setVehicles(resources.vehicles);
        setDispatchHistory(resources.dispatchHistory);
        const openIncidents = incidents
          .filter((item) => item.status !== "Resolved" && item.status !== "Closed")
          .slice(0, 8)
          .map((item) => ({
            id: item.id,
            type: item.type,
            area: item.district,
            priority: item.priority,
            affectedCustomers: item.affectedCustomers,
          }));
        setPendingIncidents(openIncidents);
        if (openIncidents[0]) setIncidentId(openIncidents[0].id);
        if (resources.teams[0]) setTeamName(resources.teams[0].name);
        if (resources.vehicles[0]) setVehicleName(resources.vehicles[0].name);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load resource data.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const availableTeams = teams.filter((team) => !team.busy);
  const availableVehicles = vehicles.filter((vehicle) => vehicle.status === "Available");
  const selectedIncident = pendingIncidents.find((incident) => incident.id === incidentId) ?? pendingIncidents[0];
  const selectedTeam = teams.find((team) => team.name === teamName) ?? teams[0];
  const selectedVehicle = vehicles.find((vehicle) => vehicle.name === vehicleName) ?? vehicles[0];

  const recommendation = useMemo(() => {
    const candidateTeams = teams
      .filter((team) => !team.busy)
      .sort((a, b) => a.etaMinutes - b.etaMinutes || a.workload - b.workload);
    return candidateTeams[0] ?? teams[0] ?? { name: "N/A", lead: "N/A", status: "Unavailable", location: "N/A", workload: 0, etaMinutes: 0, busy: true };
  }, [teams]);

  const workloadAverage = teams.length ? Math.round(teams.reduce((sum, team) => sum + team.workload, 0) / teams.length) : 0;
  const vehicleUtilization = vehicles.length ? Math.round(vehicles.reduce((sum, vehicle) => sum + vehicle.utilization, 0) / vehicles.length) : 0;

  function dispatchAssignment() {
    if (!selectedIncident || !selectedTeam) return;
    const eta = `${Math.max(8, selectedTeam.etaMinutes || 14)} min`;
    const nextEntry = {
      id: `DSP-${Math.floor(1000 + Math.random() * 9000)}`,
      incident: selectedIncident.id,
      team: selectedTeam.name,
      eta,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "Dispatched",
    };
    setDispatchHistory((history) => [nextEntry, ...history].slice(0, 6));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resource Dispatch & Assignment"
        subtitle="Optimize crew allocation, dispatch recommendations, and ETA updates."
        actions={
          <>
            <button onClick={dispatchAssignment} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
              Confirm Dispatch
            </button>
            <button
              onClick={() => {
                const blob = new Blob([JSON.stringify(dispatchHistory, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "dispatch-log.json";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700"
            >
              Export Dispatch Log
            </button>
          </>
        }
      />
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Available Crews", String(availableTeams.length), "Ready for assignment"],
          ["Available Vehicles", String(availableVehicles.length), "Operational and online"],
          ["Avg Workload", `${workloadAverage}%`, "Across active teams"],
          ["Vehicle Utilization", `${vehicleUtilization}%`, "Fleet average today"],
        ].map(([title, value, hint]) => (
          <div key={title} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">{title}</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1.7fr]">
        <SurfaceCard title="Dispatch Recommendation Engine" subtitle="AI-assisted assignment based on proximity and workload">
          <div className="space-y-4">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
              <p className="text-xs uppercase tracking-wide text-blue-700">Recommended Team</p>
              <p className="mt-1 text-lg font-semibold text-blue-900">{recommendation.name}</p>
              <p className="text-sm text-blue-700">
                ETA {recommendation.etaMinutes} min from {recommendation.location} with {recommendation.workload}% workload.
              </p>
            </div>
            <div className="space-y-2">
              {pendingIncidents.map((incident) => (
                <div key={incident.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-3">
                  <div>
                    <p className="font-medium text-gray-900">{incident.id} · {incident.type}</p>
                    <p className="text-sm text-gray-600">{incident.area} · {incident.affectedCustomers} customers affected</p>
                  </div>
                  <span className={`rounded-md px-2 py-1 text-xs font-medium ${priorityTone(incident.priority)}`}>{incident.priority}</span>
                </div>
              ))}
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Manual Dispatch Assignment">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm text-gray-700">
              Incident
              <select value={incidentId} onChange={(event) => setIncidentId(event.target.value)} className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                {pendingIncidents.map((incident) => (
                  <option key={incident.id} value={incident.id}>
                    {incident.id} ({incident.priority})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm text-gray-700">
              Crew
              <select value={teamName} onChange={(event) => setTeamName(event.target.value)} className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                {teams.map((team) => (
                  <option key={team.name} value={team.name}>
                    {team.name} ({team.status})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm text-gray-700">
              Vehicle
              <select value={vehicleName} onChange={(event) => setVehicleName(event.target.value)} className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                {vehicles.map((vehicle) => (
                  <option key={vehicle.name} value={vehicle.name}>
                    {vehicle.name} ({vehicle.status})
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
              <p className="font-medium text-gray-900">ETA Preview</p>
              <p className="mt-1">
                {selectedTeam?.name} with {selectedVehicle?.name} to {selectedIncident?.area}:{" "}
                <span className="font-semibold text-gray-900">{Math.max(8, selectedTeam?.etaMinutes || 14)} min</span>
              </p>
            </div>
          </div>
          <button onClick={dispatchAssignment} className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
            Assign and Notify Team
          </button>
        </SurfaceCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SurfaceCard title="Crew & Technician Availability">
          <div className="space-y-3">
            {teams.map((team) => (
              <article key={team.name} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">{team.name}</h3>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor(team.status)}`}>{team.status}</span>
                </div>
                <p className="mt-1 text-sm text-gray-700">Lead: {team.lead} · {team.location}</p>
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-gray-500">
                    <span>Workload Balance</span>
                    <span>{team.workload}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${team.workload}%` }} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Dispatch History & Utilization">
          <div className="space-y-3">
            {dispatchHistory.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4">
                <div>
                  <p className="font-medium text-gray-900">{entry.id} · {entry.incident}</p>
                  <p className="text-sm text-gray-600">{entry.team} · ETA {entry.eta} · {entry.time}</p>
                </div>
                <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">{entry.status}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-800">Optimization Suggestion</p>
            <p className="mt-1 text-sm text-emerald-700">
              Reposition one Kigali-based vehicle to the Eastern region during peak rain windows to reduce ETA for Rwamagana and Nyagatare incidents.
            </p>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
