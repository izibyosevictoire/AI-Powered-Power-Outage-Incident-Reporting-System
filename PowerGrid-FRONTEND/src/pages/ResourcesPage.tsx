import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import {
  createFieldTeamApi,
  deleteFieldTeamApi,
  dispatchFieldTeamApi,
  getDispatchRecommendationApi,
  getResourcesApi,
  updateFieldTeamApi,
  type DispatchRecommendation,
  type ResourcesPayload,
} from "../lib/operationsApi";
import { downloadBrandedPdf } from "../lib/pdfExport";
import { RWANDA_DISTRICTS } from "../lib/rwandaMap";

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

type TeamRow = ResourcesPayload["teams"][number];
type TechnicianRow = ResourcesPayload["technicians"][number];
type OpenIncident = ResourcesPayload["openIncidents"][number];

export function ResourcesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [recommendationLoading, setRecommendationLoading] = useState(false);
  const [technicians, setTechnicians] = useState<TechnicianRow[]>([]);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [openIncidents, setOpenIncidents] = useState<OpenIncident[]>([]);
  const [dispatchHistory, setDispatchHistory] = useState<ResourcesPayload["dispatchHistory"]>([]);
  const [incidentId, setIncidentId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [recommendation, setRecommendation] = useState<DispatchRecommendation | null>(null);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamNameInput, setTeamNameInput] = useState("");
  const [teamDistrictInput, setTeamDistrictInput] = useState("");
  const [teamLeadIdInput, setTeamLeadIdInput] = useState("");
  const [teamMemberIdsInput, setTeamMemberIdsInput] = useState<string[]>([]);
  const [error, setError] = useState("");

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getResourcesApi();
      setTechnicians(data.technicians);
      setTeams(data.teams);
      setOpenIncidents(data.openIncidents);
      setDispatchHistory(data.dispatchHistory);
      setIncidentId((current) => current || data.openIncidents[0]?.id || "");
      setTeamId((current) => current || data.teams[0]?.id || "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load dispatch data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  useEffect(() => {
    if (!incidentId) {
      setRecommendation(null);
      return;
    }
    let mounted = true;
    setRecommendationLoading(true);
    void getDispatchRecommendationApi(incidentId)
      .then((result) => {
        if (mounted) setRecommendation(result);
      })
      .catch(() => {
        if (mounted) setRecommendation(null);
      })
      .finally(() => {
        if (mounted) setRecommendationLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [incidentId, teams.length]);

  const availableTeams = teams.filter((team) => team.status === "Available");
  const selectedIncident = openIncidents.find((incident) => incident.id === incidentId) ?? openIncidents[0];
  const selectedTeam = teams.find((team) => team.id === teamId) ?? teams[0];

  const pendingPagination = usePagination(openIncidents, 6);
  const teamsPagination = usePagination(teams, 6);
  const dispatchPagination = usePagination(dispatchHistory, 6);
  const staffPagination = usePagination(technicians, 8);

  function resetTeamForm() {
    setEditingTeamId(null);
    setTeamNameInput("");
    setTeamDistrictInput("");
    setTeamLeadIdInput("");
    setTeamMemberIdsInput([]);
  }

  function startEditTeam(teamIdToEdit: string) {
    const team = teams.find((row) => row.id === teamIdToEdit);
    if (!team) return;
    setEditingTeamId(team.id);
    setTeamNameInput(team.name);
    setTeamDistrictInput(team.baseDistrict);
    setTeamLeadIdInput(team.leadUserId);
    setTeamMemberIdsInput(team.memberUserIds.filter((id) => id !== team.leadUserId));
  }

  async function saveTeam() {
    if (!teamNameInput.trim()) {
      setError("Team name is required.");
      return;
    }
    if (!teamLeadIdInput) {
      setError("Please select a team lead.");
      return;
    }
    if (teamMemberIdsInput.length === 0) {
      setError("Please add at least one technician.");
      return;
    }
    if (!teamDistrictInput.trim()) {
      setError("Team base district is required for proximity matching.");
      return;
    }

    setSaving(true);
    setError("");
    const payload = {
      name: teamNameInput.trim(),
      leadUserId: teamLeadIdInput,
      memberUserIds: teamMemberIdsInput,
      baseDistrict: teamDistrictInput.trim(),
    };

    try {
      if (editingTeamId) {
        await updateFieldTeamApi(editingTeamId, payload);
      } else {
        await createFieldTeamApi(payload);
      }
      resetTeamForm();
      await loadResources();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save team.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteTeam(id: string) {
    setError("");
    try {
      await deleteFieldTeamApi(id);
      if (teamId === id) setTeamId("");
      await loadResources();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete team.");
    }
  }

  async function dispatchAssignment(preferredTeamId?: string) {
    const targetTeamId = preferredTeamId ?? teamId;
    if (!selectedIncident || !targetTeamId) return;
    setSaving(true);
    setError("");
    try {
      await dispatchFieldTeamApi({ incidentId: selectedIncident.id, teamId: targetTeamId });
      await loadResources();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "Unable to dispatch team.");
    } finally {
      setSaving(false);
    }
  }

  function applyRecommendation() {
    if (!recommendation?.recommendedTeamId) return;
    setTeamId(recommendation.recommendedTeamId);
  }

  const unassignedCount = useMemo(
    () => openIncidents.filter((incident) => incident.assignedTo === "Unassigned").length,
    [openIncidents],
  );

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading dispatch workspace…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resource Dispatch & Assignment"
        subtitle="Create real field teams from registered technicians and dispatch the nearest available crew by district."
        actions={
          <>
            <button
              disabled={saving || !incidentId || !teamId}
              onClick={() => void dispatchAssignment()}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Dispatching…" : "Assign Team"}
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
                    : ["No dispatch entries yet."]),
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
          ["Available Crews", String(availableTeams.length), "Not on an open incident"],
          ["Registered Teams", String(teams.length), "Persisted field teams"],
          ["Technicians", String(technicians.length), "From user directory"],
          ["Need Dispatch", String(unassignedCount), "Open & unassigned"],
        ].map(([title, value, hint]) => (
          <div key={title} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">{title}</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1.7fr]">
        <SurfaceCard title="AI Dispatch Recommendation" subtitle="Nearest team by district, GPS distance, and technician region">
          <div className="space-y-4">
            <label className="block space-y-1 text-sm text-gray-700">
              Incident to analyze
              <select
                value={incidentId}
                onChange={(event) => setIncidentId(event.target.value)}
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
              >
                {openIncidents.length === 0 ? <option value="">No open incidents</option> : null}
                {openIncidents.map((incident) => (
                  <option key={incident.id} value={incident.id}>
                    {incident.id} — {incident.area} ({incident.priority})
                  </option>
                ))}
              </select>
            </label>

            {recommendationLoading ? (
              <div className="flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing nearest crews for {selectedIncident?.area ?? "incident"}…
              </div>
            ) : recommendation ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <div className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                    <div>
                      <p className="text-xs uppercase tracking-wide text-blue-700">Recommended team · {recommendation.confidenceScore}% match</p>
                      <p className="mt-1 text-lg font-semibold text-blue-900">{recommendation.recommendedTeamName}</p>
                      <p className="mt-1 text-sm text-blue-800">
                        ETA ~{recommendation.etaMinutes} min · ~{recommendation.distanceKm} km from {recommendation.incidentDistrict}
                      </p>
                      <p className="mt-2 text-sm text-blue-900">{recommendation.reasoning}</p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={applyRecommendation}
                    className="rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm font-semibold text-blue-700"
                  >
                    Use recommended team
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void dispatchAssignment(recommendation.recommendedTeamId)}
                    className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Dispatch recommended team
                  </button>
                </div>
                {recommendation.alternatives.length > 0 ? (
                  <div className="rounded-lg border border-gray-200 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Alternatives</p>
                    <ul className="mt-2 space-y-2 text-sm text-gray-700">
                      {recommendation.alternatives.map((alt) => (
                        <li key={alt.teamId} className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {alt.teamName} ({alt.baseDistrict}) — {alt.confidenceScore}% · ETA {alt.etaMinutes} min
                          </span>
                          <button
                            type="button"
                            onClick={() => setTeamId(alt.teamId)}
                            className="text-xs font-semibold text-blue-600 hover:underline"
                          >
                            Select
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : teams.length === 0 ? (
              <p className="text-sm text-gray-600">Create at least one field team below to enable AI recommendations.</p>
            ) : (
              <p className="text-sm text-gray-600">Select an open incident to get a regional crew recommendation.</p>
            )}

            <div className="space-y-2">
              {pendingPagination.paginatedItems.map((incident) => (
                <button
                  type="button"
                  key={incident.id}
                  onClick={() => setIncidentId(incident.id)}
                  className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-left ${
                    incident.id === incidentId ? "border-blue-300 bg-blue-50" : "border-gray-200"
                  }`}
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {incident.id} · {incident.type}
                    </p>
                    <p className="text-sm text-gray-600">
                      {incident.area} · {incident.affectedCustomers} customers · Assigned: {incident.assignedTo}
                    </p>
                  </div>
                  <span className={`rounded-md px-2 py-1 text-xs font-medium ${priorityTone(incident.priority)}`}>{incident.priority}</span>
                </button>
              ))}
              <ListPagination
                page={pendingPagination.page}
                totalPages={pendingPagination.totalPages}
                totalItems={pendingPagination.totalItems}
                pageSize={pendingPagination.pageSize}
                onPageChange={pendingPagination.setPage}
              />
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Manual Team Assignment">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm text-gray-700">
              Incident
              <select
                value={incidentId}
                onChange={(event) => setIncidentId(event.target.value)}
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
              >
                {openIncidents.map((incident) => (
                  <option key={incident.id} value={incident.id}>
                    {incident.id} ({incident.priority})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm text-gray-700">
              Crew
              <select
                value={teamId}
                onChange={(event) => setTeamId(event.target.value)}
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
              >
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name} — {team.baseDistrict} ({team.status})
                  </option>
                ))}
              </select>
            </label>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700 md:col-span-2">
              <p className="font-medium text-gray-900">Assignment preview</p>
              <p className="mt-1">
                {selectedTeam?.name ?? "—"} ({selectedTeam?.baseDistrict ?? "—"}) → {selectedIncident?.area ?? "—"}:{" "}
                <span className="font-semibold text-gray-900">{selectedTeam?.memberCount ?? 0} technicians</span>
              </p>
            </div>
          </div>
          <button
            disabled={saving || !incidentId || !teamId}
            onClick={() => void dispatchAssignment()}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            Assign team to incident
          </button>
        </SurfaceCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SurfaceCard title="Team management" subtitle="Teams are saved to the database and used for proximity dispatch">
          {technicians.length === 0 ? (
            <p className="mb-3 text-sm text-amber-700">
              No technicians found. Register users with the Technician role and set their region (e.g. Nyagatare).
            </p>
          ) : null}
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="space-y-1 text-sm text-gray-700">
                Team name
                <input
                  value={teamNameInput}
                  onChange={(event) => setTeamNameInput(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                  placeholder="e.g. Team East"
                />
              </label>
              <label className="space-y-1 text-sm text-gray-700">
                Base district
                <input
                  list="rwanda-districts"
                  value={teamDistrictInput}
                  onChange={(event) => setTeamDistrictInput(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                  placeholder="e.g. Nyagatare"
                />
                <datalist id="rwanda-districts">
                  {RWANDA_DISTRICTS.map((district) => (
                    <option key={district} value={district} />
                  ))}
                </datalist>
              </label>
              <label className="space-y-1 text-sm text-gray-700">
                Team lead
                <select
                  value={teamLeadIdInput}
                  onChange={(event) => setTeamLeadIdInput(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                >
                  <option value="">Select lead</option>
                  {technicians.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.region})
                    </option>
                  ))}
                </select>
              </label>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
                <p className="font-medium text-gray-900">Members selected</p>
                <p className="mt-1">{teamMemberIdsInput.length + (teamLeadIdInput ? 1 : 0)} technicians</p>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-sm font-medium text-gray-900">Team members</p>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {staffPagination.paginatedItems.map((member) => (
                  <label key={member.id} className="flex items-center gap-2 rounded-md border border-gray-200 p-2 text-sm">
                    <input
                      type="checkbox"
                      checked={teamMemberIdsInput.includes(member.id) || teamLeadIdInput === member.id}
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
                      {member.name}{" "}
                      <span className="text-gray-500">
                        ({member.region}) · {member.department}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <ListPagination
                page={staffPagination.page}
                totalPages={staffPagination.totalPages}
                totalItems={staffPagination.totalItems}
                pageSize={staffPagination.pageSize}
                onPageChange={staffPagination.setPage}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                disabled={saving}
                onClick={() => void saveTeam()}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {editingTeamId ? "Update team" : "Create team"}
              </button>
              <button onClick={resetTeamForm} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700">
                Clear
              </button>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Field teams">
          <div className="space-y-3">
            {teamsPagination.paginatedItems.map((team) => (
              <article key={team.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">{team.name}</h3>
                  <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusColor(team.status)}`}>{team.status}</span>
                </div>
                <p className="mt-1 text-sm text-gray-700">
                  Lead: {team.leadName} · Base: {team.baseDistrict}
                </p>
                <p className="mt-1 text-sm text-gray-700">Members: {team.memberNames.join(", ") || "None"}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => startEditTeam(team.id)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => void deleteTeam(team.id)}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
            <ListPagination
              page={teamsPagination.page}
              totalPages={teamsPagination.totalPages}
              totalItems={teamsPagination.totalItems}
              pageSize={teamsPagination.pageSize}
              onPageChange={teamsPagination.setPage}
            />
            {teams.length === 0 ? (
              <p className="text-sm text-gray-500">No teams yet. Create a team with a base district near your coverage area.</p>
            ) : null}
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Dispatch history">
        <div className="space-y-3">
          {dispatchPagination.paginatedItems.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4">
              <div>
                <p className="font-medium text-gray-900">
                  {entry.id} · {entry.incident}
                </p>
                <p className="text-sm text-gray-600">
                  {entry.team} · ETA {entry.eta} · {entry.time}
                </p>
              </div>
              <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">{entry.status}</span>
            </div>
          ))}
          <ListPagination
            page={dispatchPagination.page}
            totalPages={dispatchPagination.totalPages}
            totalItems={dispatchPagination.totalItems}
            pageSize={dispatchPagination.pageSize}
            onPageChange={dispatchPagination.setPage}
          />
          {dispatchHistory.length === 0 ? <p className="text-sm text-gray-500">No dispatch assignments yet.</p> : null}
        </div>
      </SurfaceCard>
    </div>
  );
}
