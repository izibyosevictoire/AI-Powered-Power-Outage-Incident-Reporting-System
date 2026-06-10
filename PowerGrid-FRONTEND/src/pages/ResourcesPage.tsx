import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, History, Loader2, Sparkles, Truck, Users } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../app/components/ui/alert-dialog";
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
import { btnPrimarySm } from "../lib/brandConfig";

type Tab = "dispatch" | "teams" | "history";
type TeamRow = ResourcesPayload["teams"][number];
type TechnicianRow = ResourcesPayload["technicians"][number];
type OpenIncident = ResourcesPayload["openIncidents"][number];

const inputClass =
  "h-9 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus:border-[#005BAA] focus:ring-1 focus:ring-[#005BAA]/30";

function clean(value: string | undefined) {
  const v = (value ?? "").trim();
  return !v || v === "N/A" ? "" : v;
}

function techWorkAddress(t: TechnicianRow) {
  return clean(t.region) || clean(t.address);
}

function isReady(t: TechnicianRow) {
  return Boolean(techWorkAddress(t));
}

function statusColor(status: string) {
  if (status === "Available") return "bg-[#EAF3FC] text-gray-900";
  if (status === "Assigned") return "bg-amber-100 text-amber-700";
  return "bg-gray-100 text-gray-700";
}

function priorityTone(priority: string) {
  if (priority === "Critical") return "bg-red-100 text-red-700";
  if (priority === "High") return "bg-orange-100 text-orange-700";
  return "bg-[#EAF3FC] text-gray-900";
}

export function ResourcesPage() {
  const [tab, setTab] = useState<Tab>("dispatch");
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
  const [teamName, setTeamName] = useState("");
  const [teamDistrict, setTeamDistrict] = useState("");
  const [teamLeadId, setTeamLeadId] = useState("");
  const [teamMemberIds, setTeamMemberIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTeamTarget, setDeleteTeamTarget] = useState<TeamRow | null>(null);
  const [deletingTeam, setDeletingTeam] = useState(false);

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getResourcesApi();
      setTechnicians(data.technicians);
      setTeams(data.teams);
      setOpenIncidents(data.openIncidents);
      setDispatchHistory(data.dispatchHistory);
      setIncidentId((c) => c || data.openIncidents[0]?.id || "");
      setTeamId((c) => c || data.teams.find((t) => t.status === "Available")?.id || data.teams[0]?.id || "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load dispatch data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  useEffect(() => {
    if (!incidentId || tab !== "dispatch") {
      setRecommendation(null);
      return;
    }
    let mounted = true;
    setRecommendationLoading(true);
    void getDispatchRecommendationApi(incidentId)
      .then((r) => mounted && setRecommendation(r))
      .catch(() => mounted && setRecommendation(null))
      .finally(() => mounted && setRecommendationLoading(false));
    return () => {
      mounted = false;
    };
  }, [incidentId, teams.length, technicians.length, tab]);

  const readyTechs = useMemo(() => technicians.filter(isReady), [technicians]);
  const incompleteCount = technicians.length - readyTechs.length;
  const availableTeams = teams.filter((t) => t.status === "Available");
  const selectedIncident = openIncidents.find((i) => i.id === incidentId);
  const selectedTeam = teams.find((t) => t.id === teamId);
  const unassignedCount = openIncidents.filter((i) => i.assignedTo === "Unassigned").length;

  const incidentPagination = usePagination(openIncidents, 8);
  const teamsPagination = usePagination(teams, 6);
  const historyPagination = usePagination(dispatchHistory, 8);

  function resetTeamForm() {
    setEditingTeamId(null);
    setTeamName("");
    setTeamDistrict("");
    setTeamLeadId("");
    setTeamMemberIds([]);
  }

  function startEditTeam(id: string) {
    const team = teams.find((t) => t.id === id);
    if (!team) return;
    setTab("teams");
    setEditingTeamId(team.id);
    setTeamName(team.name);
    setTeamDistrict(team.baseDistrict);
    setTeamLeadId(team.leadUserId);
    setTeamMemberIds(team.memberUserIds.filter((m) => m !== team.leadUserId));
  }

  function pickLead(leadId: string) {
    setTeamLeadId(leadId);
    const lead = technicians.find((t) => t.id === leadId);
    if (lead && !teamDistrict.trim()) setTeamDistrict(techWorkAddress(lead));
  }

  async function saveTeam() {
    if (!teamName.trim()) return setError("Team name is required.");
    if (!teamLeadId) return setError("Select a team lead.");
    if (teamMemberIds.length === 0) return setError("Add at least one technician.");
    if (!teamDistrict.trim()) return setError("Base district is required.");
    const lead = technicians.find((t) => t.id === teamLeadId);
    if (lead && !isReady(lead)) return setError("Team lead needs a work address in User Management.");

    const savedName = teamName.trim();
    const wasEdit = Boolean(editingTeamId);

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = { name: savedName, leadUserId: teamLeadId, memberUserIds: teamMemberIds, baseDistrict: teamDistrict.trim() };
      if (wasEdit) await updateFieldTeamApi(editingTeamId!, payload);
      else await createFieldTeamApi(payload);
      resetTeamForm();
      setSuccess(wasEdit ? `Team "${savedName}" updated successfully.` : `Team "${savedName}" created successfully.`);
      await loadResources();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save team.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteTeam() {
    if (!deleteTeamTarget) return;
    setDeletingTeam(true);
    setError("");
    setSuccess("");
    try {
      await deleteFieldTeamApi(deleteTeamTarget.id);
      const removedName = deleteTeamTarget.name;
      if (teamId === deleteTeamTarget.id) setTeamId("");
      if (editingTeamId === deleteTeamTarget.id) resetTeamForm();
      setDeleteTeamTarget(null);
      setSuccess(`Team "${removedName}" deleted successfully.`);
      await loadResources();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete team.");
      setDeleteTeamTarget(null);
    } finally {
      setDeletingTeam(false);
    }
  }

  async function dispatch(teamOverride?: string) {
    const id = teamOverride ?? teamId;
    if (!incidentId || !id) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const result = await dispatchFieldTeamApi({ incidentId, teamId: id });
      setSuccess(
        result.message ||
          `${result.teamName} assigned to ${result.incidentId}. Crew notified.`,
      );
      await loadResources();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to dispatch team.");
    } finally {
      setSaving(false);
    }
  }

  function exportLog() {
    void downloadBrandedPdf(
      "dispatch-log.pdf",
      "Resource Dispatch Log",
      [
        `Generated: ${new Date().toLocaleString()}`,
        "",
        ...dispatchHistory.map((e) => `${e.id} | ${e.incident} | ${e.team} | ${e.eta} | ${e.time}`),
      ],
      { reportSubtitle: "Dispatch history" },
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#005BAA]" />
        Loading...
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof Truck }[] = [
    { id: "dispatch", label: "Dispatch", icon: Truck },
    { id: "teams", label: "Teams & Technicians", icon: Users },
    { id: "history", label: "History", icon: History },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dispatch & Resources"
        subtitle="Assign the nearest crew to open incidents. Manage teams under the Teams tab."
      />

      {error ? <p className="rounded-lg border border-gray-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {success ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{success}</p>
      ) : null}

      {incompleteCount > 0 ? (
        <p className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {incompleteCount} technician(s) missing work address  -  fix in User Management.
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Unassigned", unassignedCount],
          ["Available crews", availableTeams.length],
          ["Teams", teams.length],
          ["Ready techs", readyTechs.length],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-gray-200 bg-white px-3 py-2">
            <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500">{label}</p>
            <p className="text-xl font-semibold text-gray-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition ${
              tab === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === "dispatch" ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <SurfaceCard title="Open incidents" subtitle="Select one to dispatch">
            {openIncidents.length === 0 ? (
              <p className="text-sm text-gray-500">No open incidents.</p>
            ) : (
              <div className="space-y-2">
                {incidentPagination.paginatedItems.map((incident) => (
                  <button
                    key={incident.id}
                    type="button"
                    onClick={() => setIncidentId(incident.id)}
                    className={`w-full rounded-lg border p-3 text-left transition ${
                      incident.id === incidentId ? "border-[#005BAA] bg-[#EAF3FC]" : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{incident.id}</p>
                        <p className="text-xs text-gray-600">
                          {incident.area} | {incident.type}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {incident.assignedTo === "Unassigned" ? "Needs crew" : `Assigned: ${incident.assignedTo}`}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${priorityTone(incident.priority)}`}>
                        {incident.priority}
                      </span>
                    </div>
                  </button>
                ))}
                <ListPagination
                  page={incidentPagination.page}
                  totalPages={incidentPagination.totalPages}
                  totalItems={incidentPagination.totalItems}
                  pageSize={incidentPagination.pageSize}
                  onPageChange={incidentPagination.setPage}
                />
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard title="Assign crew" subtitle={selectedIncident ? `${selectedIncident.id} | ${selectedIncident.area}` : "Pick an incident first"}>
            {!selectedIncident ? (
              <p className="text-sm text-gray-500">Select an incident from the list.</p>
            ) : (
              <div className="space-y-4">
                {recommendationLoading ? (
                  <div className="flex items-center gap-2 rounded-lg bg-[#EAF3FC] px-3 py-2 text-sm text-gray-900">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Finding nearest crew...
                  </div>
                ) : recommendation ? (
                  <div className="rounded-lg border border-gray-100 bg-[#EAF3FC] p-3">
                    <div className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-4 w-4 text-[#005BAA]" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#005BAA]">AI pick | {recommendation.confidenceScore}% match</p>
                        <p className="font-semibold text-gray-900">{recommendation.recommendedTeamName}</p>
                        <p className="text-xs text-gray-900">
                          ETA ~{recommendation.etaMinutes} min | ~{recommendation.distanceKm} km
                        </p>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            setTeamId(recommendation.recommendedTeamId);
                            void dispatch(recommendation.recommendedTeamId);
                          }}
                          className={`mt-2 ${btnPrimarySm}`}
                        >
                          Assign AI pick
                        </button>
                      </div>
                    </div>
                  </div>
                ) : teams.length === 0 ? (
                  <p className="text-sm text-gray-600">Create a team first (Teams tab).</p>
                ) : null}

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-gray-700">Or choose crew manually</span>
                  <select value={teamId} onChange={(e) => setTeamId(e.target.value)} className={inputClass}>
                    {teams.length === 0 ? <option value="">No teams</option> : null}
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name} | {team.baseDistrict} ({team.status})
                      </option>
                    ))}
                  </select>
                </label>

                {selectedTeam ? (
                  <p className="text-xs text-gray-600">
                    {selectedTeam.name} to {selectedIncident.area} | {selectedTeam.memberCount} technicians | Lead: {selectedTeam.leadName}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving || !teamId}
                    onClick={() => void dispatch()}
                    className="rounded-md bg-[#005BAA] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? "Assigning..." : "Assign crew"}
                  </button>
                  {selectedIncident?.assignedTo !== "Unassigned" ? (
                    <span className="text-[11px] text-gray-500">Current: {selectedIncident.assignedTo}</span>
                  ) : null}
                </div>

                {teams.length === 0 ? (
                  <button type="button" onClick={() => setTab("teams")} className="text-xs font-medium text-[#005BAA] hover:underline">
                    Go to Teams tab to create a crew.
                  </button>
                ) : null}
              </div>
            )}
          </SurfaceCard>
        </div>
      ) : null}

      {tab === "teams" ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <SurfaceCard
            title={editingTeamId ? "Edit team" : "New team"}
            subtitle="Technicians need a work address (set when invited)"
            right={
              editingTeamId ? (
                <button type="button" onClick={resetTeamForm} className="text-xs font-medium text-gray-600 hover:underline">
                  Cancel edit
                </button>
              ) : null
            }
          >
            <div className="space-y-3">
              {tab === "teams" && success && !error ? (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">{success}</p>
              ) : null}
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-xs text-gray-600">Team name</span>
                  <input value={teamName} onChange={(e) => setTeamName(e.target.value)} className={inputClass} placeholder="Team East" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-gray-600">Base district</span>
                  <input list="team-districts" value={teamDistrict} onChange={(e) => setTeamDistrict(e.target.value)} className={inputClass} placeholder="Nyagatare" />
                  <datalist id="team-districts">
                    {RWANDA_DISTRICTS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs text-gray-600">Team lead</span>
                <select value={teamLeadId} onChange={(e) => pickLead(e.target.value)} className={inputClass}>
                  <option value="">Select lead</option>
                  {readyTechs.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} | {techWorkAddress(t)}
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <p className="text-xs font-medium text-gray-700">Members</p>
                <div className="mt-1 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-gray-200 p-2">
                  {readyTechs.length === 0 ? (
                    <p className="text-xs text-amber-700">No dispatch-ready technicians.</p>
                  ) : (
                    readyTechs.map((t) => (
                      <label key={t.id} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={teamMemberIds.includes(t.id) || teamLeadId === t.id}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setTeamMemberIds((ids) => [...ids, t.id]);
                              if (!teamLeadId) pickLead(t.id);
                            } else {
                              setTeamMemberIds((ids) => ids.filter((id) => id !== t.id));
                              if (teamLeadId === t.id) setTeamLeadId("");
                            }
                          }}
                        />
                        <span>
                          {t.name} | {techWorkAddress(t)}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <button type="button" disabled={saving} onClick={() => void saveTeam()} className="rounded-lg bg-[#005BAA] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {saving ? "Saving..." : editingTeamId ? "Update team" : "Create team"}
              </button>
            </div>
          </SurfaceCard>

          <div className="space-y-5">
            <SurfaceCard title="Technicians" subtitle={`${readyTechs.length} ready | ${technicians.length} total`}>
              {technicians.length === 0 ? (
                <p className="text-sm text-gray-500">Invite technicians in User Management.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 text-gray-500">
                        <th className="pb-2 pr-2 font-medium">Name</th>
                        <th className="pb-2 pr-2 font-medium">Work address</th>
                        <th className="pb-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {technicians.map((t) => (
                        <tr key={t.id} className="border-b border-gray-100">
                          <td className="py-2 pr-2">
                            <p className="font-medium text-gray-900">{t.name}</p>
                          </td>
                          <td className="py-2 pr-2 text-gray-700">{techWorkAddress(t) || " - "}</td>
                          <td className="py-2">
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${isReady(t) ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                              {isReady(t) ? "Ready" : "Incomplete"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SurfaceCard>

            <SurfaceCard title="Saved teams" subtitle={`${availableTeams.length} available`}>
              {teams.length === 0 ? (
                <p className="text-sm text-gray-500">No teams yet.</p>
              ) : (
                <div className="space-y-2">
                  {teamsPagination.paginatedItems.map((team) => (
                    <div key={team.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{team.name}</p>
                        <p className="text-xs text-gray-600">
                          {team.baseDistrict} | Lead: {team.leadName} | {team.memberCount} members
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${statusColor(team.status)}`}>{team.status}</span>
                        <button type="button" onClick={() => startEditTeam(team.id)} className="text-xs font-medium text-[#005BAA] hover:underline">
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTeamTarget(team)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  <ListPagination
                    page={teamsPagination.page}
                    totalPages={teamsPagination.totalPages}
                    totalItems={teamsPagination.totalItems}
                    pageSize={teamsPagination.pageSize}
                    onPageChange={teamsPagination.setPage}
                  />
                </div>
              )}
            </SurfaceCard>
          </div>
        </div>
      ) : null}

      {tab === "history" ? (
        <SurfaceCard
          title="Dispatch history"
          subtitle="Recent assignments"
          right={
            <button type="button" onClick={exportLog} className="text-xs font-medium text-[#005BAA] hover:underline">
              Export PDF
            </button>
          }
        >
          {dispatchHistory.length === 0 ? (
            <p className="text-sm text-gray-500">No dispatches yet.</p>
          ) : (
            <div className="space-y-2">
              {historyPagination.paginatedItems.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {entry.incident} to {entry.team}
                    </p>
                    <p className="text-xs text-gray-500">
                      {entry.id} | ETA {entry.eta} | {entry.time}
                    </p>
                  </div>
                  <span className="rounded bg-[#EAF3FC] px-2 py-0.5 text-[10px] font-medium text-gray-900">{entry.status}</span>
                </div>
              ))}
              <ListPagination
                page={historyPagination.page}
                totalPages={historyPagination.totalPages}
                totalItems={historyPagination.totalItems}
                pageSize={historyPagination.pageSize}
                onPageChange={historyPagination.setPage}
              />
            </div>
          )}
        </SurfaceCard>
      ) : null}

      <AlertDialog open={Boolean(deleteTeamTarget)} onOpenChange={(open) => !open && !deletingTeam && setDeleteTeamTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete team?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTeamTarget ? (
                <>
                  Are you sure you want to delete <span className="font-semibold text-gray-900">{deleteTeamTarget.name}</span>?
                  This removes the crew from dispatch ({deleteTeamTarget.memberCount} member
                  {deleteTeamTarget.memberCount === 1 ? "" : "s"}). This cannot be undone.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingTeam}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletingTeam || !deleteTeamTarget}
              className="bg-red-600 hover:bg-red-700"
              onClick={(event) => {
                event.preventDefault();
                void confirmDeleteTeam();
              }}
            >
              {deletingTeam ? "Deleting..." : "Delete team"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
