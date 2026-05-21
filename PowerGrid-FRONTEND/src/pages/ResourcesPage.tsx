import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { assignIncidentTeamApi, listIncidentsApi } from "../lib/incidentApi";
import { getUsersApi } from "../lib/adminApi";
import { getResourcesApi } from "../lib/operationsApi";
import { downloadBrandedPdf } from "../lib/pdfExport";

function statusColor(status: string) {
  if (status === "Available") return "bg-blue-100 text-blue-700";
  if (status === "Assigned") return "bg-amber-100 text-amber-700";
  return "bg-gray-100 text-gray-700";
}

function priorityTone(priority: string) {
  if (priority === "Critical") return "bg-red-100 text-red-700";
  if (priority === "High") return "bg-orange-100 text-orange-700";
  return "bg-blue-100 text-blue-700";
}

export function ResourcesPage() {
  const [staffMembers, setStaffMembers] = useState<{ id: string; name: string; department: string; region: string }[]>([]);
  const [teams, setTeams] = useState<{ id: string; name: string; leadId: string; memberIds: string[]; status: "Available" | "Assigned"; location: string }[]>([]);
  const [pendingIncidents, setPendingIncidents] = useState<{ id: string; type: string; area: string; priority: string; affectedCustomers: number; assignedTo: string }[]>([]);
  const [incidentId, setIncidentId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [dispatchHistory, setDispatchHistory] = useState<{ id: string; incident: string; team: string; eta: string; time: string; status: string }[]>([]);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamNameInput, setTeamNameInput] = useState("");
  const [teamLocationInput, setTeamLocationInput] = useState("");
  const [teamLeadIdInput, setTeamLeadIdInput] = useState("");
  const [teamMemberIdsInput, setTeamMemberIdsInput] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [users, incidents, resources] = await Promise.all([getUsersApi(), listIncidentsApi(), getResourcesApi()]);
        if (!mounted) return;
        const staff = users
          .filter((user) => {
            const role = user.role.toLowerCase();
            return role.includes("staff") || role.includes("technician");
          })
          .map((user) => ({
            id: user.id,
            name: user.name,
            department: user.department,
            region: user.region,
          }));
        setStaffMembers(staff);

        const storedTeams = localStorage.getItem("powergrid-teams");
        const storedDispatches = localStorage.getItem("powergrid-dispatch-history");
        const parsedTeams = storedTeams
          ? (JSON.parse(storedTeams) as { id: string; name: string; leadId: string; memberIds: string[]; status: "Available" | "Assigned"; location: string }[])
          : [];
        const parsedDispatches = storedDispatches
          ? (JSON.parse(storedDispatches) as { id: string; incident: string; team: string; eta: string; time: string; status: string }[])
          : [];

        const apiTeams =
          parsedTeams.length > 0
            ? parsedTeams
            : resources.teams.map((team, index) => ({
                id: `team-${index + 1}`,
                name: team.name,
                leadId: staff[0]?.id ?? "",
                memberIds: staff.slice(0, 2).map((member) => member.id),
                status: (team.status === "On Site" || team.status === "En Route" ? "Assigned" : "Available") as "Available" | "Assigned",
                location: team.location,
              }));

        setTeams(apiTeams);
        setDispatchHistory(parsedDispatches.length > 0 ? parsedDispatches : resources.dispatchHistory);
        const openIncidents = incidents
          .filter((item) => item.status !== "Resolved" && item.status !== "Closed")
          .slice(0, 8)
          .map((item) => ({
            id: item.id,
            type: item.type,
            area: item.district,
            priority: item.priority,
            affectedCustomers: item.affectedCustomers,
            assignedTo: item.assignedTo,
          }));
        setPendingIncidents(openIncidents);
        if (openIncidents[0]) setIncidentId(openIncidents[0].id);
        if (parsedTeams[0]) setTeamId(parsedTeams[0].id);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load resource data.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const availableTeams = teams.filter((team) => team.status === "Available");
  const selectedIncident = pendingIncidents.find((incident) => incident.id === incidentId) ?? pendingIncidents[0];
  const selectedTeam = teams.find((team) => team.id === teamId) ?? teams[0];

  const recommendation = useMemo(() => {
    const candidateTeams = teams
      .filter((team) => team.status === "Available")
      .sort((a, b) => b.memberIds.length - a.memberIds.length);
    return candidateTeams[0] ?? teams[0] ?? { id: "", name: "N/A", leadId: "", memberIds: [], status: "Assigned", location: "N/A" };
  }, [teams]);

  useEffect(() => {
    localStorage.setItem("powergrid-teams", JSON.stringify(teams));
  }, [teams]);

  useEffect(() => {
    localStorage.setItem("powergrid-dispatch-history", JSON.stringify(dispatchHistory));
  }, [dispatchHistory]);

  function resolveStaffName(id: string) {
    return staffMembers.find((member) => member.id === id)?.name ?? "Unknown";
  }

  async function dispatchAssignment() {
    if (!selectedIncident || !selectedTeam) return;
    setError("");
    try {
      const eta = `${Math.max(8, 8 + Math.floor(Math.random() * 18))} min`;
      await assignIncidentTeamApi(selectedIncident.id, selectedTeam.name);
      const nextEntry = {
        id: `DSP-${Math.floor(1000 + Math.random() * 9000)}`,
        incident: selectedIncident.id,
        team: selectedTeam.name,
        eta,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        status: "Dispatched",
      };
      setDispatchHistory((history) => [nextEntry, ...history].slice(0, 6));
      setTeams((current) => current.map((team) => (team.id === selectedTeam.id ? { ...team, status: "Assigned" } : team)));
      setPendingIncidents((current) =>
        current.map((incident) => (incident.id === selectedIncident.id ? { ...incident, assignedTo: selectedTeam.name } : incident)),
      );
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "Unable to assign this team.");
    }
  }

  function resetTeamForm() {
    setEditingTeamId(null);
    setTeamNameInput("");
    setTeamLocationInput("");
    setTeamLeadIdInput("");
    setTeamMemberIdsInput([]);
  }

  function startEditTeam(teamIdToEdit: string) {
    const team = teams.find((row) => row.id === teamIdToEdit);
    if (!team) return;
    setEditingTeamId(team.id);
    setTeamNameInput(team.name);
    setTeamLocationInput(team.location);
    setTeamLeadIdInput(team.leadId);
    setTeamMemberIdsInput(team.memberIds);
  }

  function saveTeam() {
    if (!teamNameInput.trim()) {
      setError("Team name is required.");
      return;
    }
    if (!teamLeadIdInput) {
      setError("Please select a team lead.");
      return;
    }
    if (teamMemberIdsInput.length === 0) {
      setError("Please add at least one staff member.");
      return;
    }

    setError("");
    const memberIds = Array.from(new Set([...teamMemberIdsInput, teamLeadIdInput]));
    const nextTeam = {
      id: editingTeamId ?? `TM-${Math.floor(1000 + Math.random() * 9000)}`,
      name: teamNameInput.trim(),
      leadId: teamLeadIdInput,
      memberIds,
      status: "Available" as const,
      location: teamLocationInput.trim() || "N/A",
    };

    if (editingTeamId) {
      setTeams((current) => current.map((team) => (team.id === editingTeamId ? { ...team, ...nextTeam, status: team.status } : team)));
    } else {
      setTeams((current) => [nextTeam, ...current]);
    }

    if (!teamId) {
      setTeamId(nextTeam.id);
    }
    resetTeamForm();
  }

  function deleteTeam(id: string) {
    setTeams((current) => {
      const next = current.filter((team) => team.id !== id);
      if (teamId === id) setTeamId(next[0]?.id ?? "");
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resource Dispatch & Assignment"
        subtitle="Manage field teams and assign them to open incidents."
        actions={
          <>
            <button onClick={dispatchAssignment} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
              Assign Team
            </button>
            <button
              onClick={() => {
                const exportedAt = new Date().toLocaleString();
                const lines = [
                  `Generated at: ${exportedAt}`,
                  "",
                  ...(dispatchHistory.length
                    ? dispatchHistory.map(
                        (entry) =>
                          `${entry.id} | Incident: ${entry.incident} | Team: ${entry.team} | ETA: ${entry.eta} | Time: ${entry.time} | Status: ${entry.status}`,
                      )
                    : ["No dispatch entries available."]),
                ];
                void downloadBrandedPdf("dispatch-log.pdf", "Resource Dispatch Log", lines, {
                  reportSubtitle: "Team assignments and dispatch history",
                });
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
          ["Registered Teams", String(teams.length), "Created in team manager"],
          ["Staff Members", String(staffMembers.length), "Real users with STAFF role"],
          ["Open Incidents", String(pendingIncidents.length), "Pending assignment and restoration"],
        ].map(([title, value, hint]) => (
          <div key={title} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">{title}</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1.7fr]">
        <SurfaceCard title="Dispatch Recommendation Engine" subtitle="Suggests available teams with stronger staffing">
          <div className="space-y-4">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
              <p className="text-xs uppercase tracking-wide text-blue-700">Recommended Team</p>
              <p className="mt-1 text-lg font-semibold text-blue-900">{recommendation.name}</p>
              <p className="text-sm text-blue-700">
                Lead {resolveStaffName(recommendation.leadId)} from {recommendation.location} with {recommendation.memberIds.length} members.
              </p>
            </div>
            <div className="space-y-2">
              {pendingIncidents.map((incident) => (
                <div key={incident.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-3">
                  <div>
                    <p className="font-medium text-gray-900">{incident.id} · {incident.type}</p>
                    <p className="text-sm text-gray-600">
                      {incident.area} · {incident.affectedCustomers} customers affected · Assigned: {incident.assignedTo}
                    </p>
                  </div>
                  <span className={`rounded-md px-2 py-1 text-xs font-medium ${priorityTone(incident.priority)}`}>{incident.priority}</span>
                </div>
              ))}
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Manual Team Assignment">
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
              <select value={teamId} onChange={(event) => setTeamId(event.target.value)} className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} ({team.status})
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
              <p className="font-medium text-gray-900">Assignment Preview</p>
              <p className="mt-1">
                {selectedTeam?.name} to {selectedIncident?.area}:{" "}
                <span className="font-semibold text-gray-900">{selectedTeam?.memberIds.length ?? 0} staff members</span>
              </p>
            </div>
          </div>
          <button onClick={dispatchAssignment} className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
            Assign Team to Incident
          </button>
        </SurfaceCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SurfaceCard title="Team Management (Create, Edit, Delete)">
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-sm text-gray-700">
                Team name
                <input
                  value={teamNameInput}
                  onChange={(event) => setTeamNameInput(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                  placeholder="e.g. Team North"
                />
              </label>
              <label className="space-y-1 text-sm text-gray-700">
                Location / Base
                <input
                  value={teamLocationInput}
                  onChange={(event) => setTeamLocationInput(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                  placeholder="e.g. Kigali Base"
                />
              </label>
              <label className="space-y-1 text-sm text-gray-700">
                Team lead (must be staff)
                <select
                  value={teamLeadIdInput}
                  onChange={(event) => setTeamLeadIdInput(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                >
                  <option value="">Select lead</option>
                  {staffMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
                <p className="font-medium text-gray-900">Members selected</p>
                <p className="mt-1">{teamMemberIdsInput.length} staff members</p>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-sm font-medium text-gray-900">Team members (real STAFF users)</p>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {staffMembers.map((member) => (
                  <label key={member.id} className="flex items-center gap-2 rounded-md border border-gray-200 p-2 text-sm">
                    <input
                      type="checkbox"
                      checked={teamMemberIdsInput.includes(member.id)}
                      onChange={(event) => {
                        if (event.target.checked) {
                          setTeamMemberIdsInput((current) => [...current, member.id]);
                          if (!teamLeadIdInput) setTeamLeadIdInput(member.id);
                        } else {
                          setTeamMemberIdsInput((current) => current.filter((id) => id !== member.id));
                          if (teamLeadIdInput === member.id) setTeamLeadIdInput("");
                        }
                      }}
                    />
                    <span>
                      {member.name} <span className="text-gray-500">({member.department})</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={saveTeam} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                {editingTeamId ? "Update Team" : "Create Team"}
              </button>
              <button onClick={resetTeamForm} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">
                Clear
              </button>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Created Teams">
          <div className="space-y-3">
            {teams.map((team) => (
              <article key={team.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">{team.name}</h3>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor(team.status)}`}>{team.status}</span>
                </div>
                <p className="mt-1 text-sm text-gray-700">Lead: {resolveStaffName(team.leadId)} · {team.location}</p>
                <p className="mt-1 text-sm text-gray-700">Members: {team.memberIds.map((id) => resolveStaffName(id)).join(", ") || "None"}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => startEditTeam(team.id)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700">
                    Edit
                  </button>
                  <button onClick={() => deleteTeam(team.id)} className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700">
                    Delete
                  </button>
                </div>
              </article>
            ))}
            {teams.length === 0 ? <p className="text-sm text-gray-500">No teams yet. Create your first team above.</p> : null}
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Dispatch History">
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
          {dispatchHistory.length === 0 ? <p className="text-sm text-gray-500">No dispatch assignments yet.</p> : null}
        </div>
      </SurfaceCard>
    </div>
  );
}
