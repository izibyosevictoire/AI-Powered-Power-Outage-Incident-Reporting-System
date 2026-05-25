import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { assignIncidentTeamApi, deleteIncidentAttachmentApi, getIncidentApi, updateIncidentStatusApi } from "../lib/incidentApi";
import { getCommunicationsApi, sendCommunicationApi, type CommunicationItem } from "../lib/operationsApi";
import { useAuth } from "../hooks/useAuth";
import type { Incident } from "../types/app";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

function resolveAttachmentUrl(url: string) {
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE_URL}${url}`;
}

function isVideoAttachment(url: string) {
  return /\.(mp4|mov|webm|ogg)$/i.test(url);
}

function attachmentFilename(url: string) {
  return url.split("/").pop() ?? "";
}

function statusPill(status: Incident["status"]) {
  if (status === "Resolved") return "bg-blue-100 text-blue-800";
  if (status === "In Progress") return "bg-blue-100 text-blue-800";
  if (status === "Assigned") return "bg-purple-100 text-purple-800";
  if (status === "Verified") return "bg-indigo-100 text-indigo-800";
  if (status === "Closed") return "bg-gray-100 text-gray-700";
  return "bg-amber-100 text-amber-800";
}

function buildDeadlineInfo(incident: Incident, nowTs: number) {
  const parsed = new Date(incident.reportedTime).getTime();
  if (Number.isNaN(parsed)) return { label: "Not available", tone: "slate" as const, dueAt: "" };

  const slaHours = incident.priority === "Critical" ? 2 : incident.priority === "High" ? 4 : incident.priority === "Medium" ? 6 : 8;
  const dueTimestamp = parsed + slaHours * 60 * 60 * 1000;
  const remainingMs = dueTimestamp - nowTs;
  const remainingMinutes = Math.round(remainingMs / 60000);
  if (incident.status === "Resolved" || incident.status === "Closed") {
    return { label: "SLA timer completed", tone: "blue" as const, dueAt: new Date(dueTimestamp).toLocaleString() };
  }
  if (remainingMs <= 0) {
    return { label: "Deadline passed", tone: "red" as const, dueAt: new Date(dueTimestamp).toLocaleString() };
  }
  if (remainingMinutes <= 60) {
    return {
      label: `Deadline in ${Math.max(0, remainingMinutes)} min`,
      tone: "amber" as const,
      dueAt: new Date(dueTimestamp).toLocaleString(),
    };
  }
  const hours = Math.floor(remainingMinutes / 60);
  const mins = Math.max(0, remainingMinutes % 60);
  return {
    label: `Deadline in ${hours}h ${mins}m`,
    tone: "blue" as const,
    dueAt: new Date(dueTimestamp).toLocaleString(),
  };
}

export function IncidentDetailPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [status, setStatus] = useState<Incident["status"]>("Reported");
  const [teamName, setTeamName] = useState("");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [deadlineNow, setDeadlineNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"timeline" | "communications" | "attachments" | "notes">("timeline");
  const [communications, setCommunications] = useState<CommunicationItem[]>([]);
  const [communicationsLoading, setCommunicationsLoading] = useState(false);
  const [communicationDraft, setCommunicationDraft] = useState("");
  const [recipientTarget, setRecipientTarget] = useState<"SUPERVISOR" | "CUSTOMER" | "BOTH">("CUSTOMER");
  const [communicationError, setCommunicationError] = useState("");
  const [communicationSuccess, setCommunicationSuccess] = useState("");
  const [sendingCommunication, setSendingCommunication] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const [deletingAttachment, setDeletingAttachment] = useState("");
  const [previewImageUrl, setPreviewImageUrl] = useState("");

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

  useEffect(() => {
    const timer = window.setInterval(() => setDeadlineNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!id) return;
      try {
        setCommunicationsLoading(true);
        setCommunicationError("");
        const response = await getCommunicationsApi();
        if (!mounted) return;
        let incidentMessages = response.history.filter((entry) => entry.incident === id);
        if (user?.role === "customer") {
          incidentMessages = incidentMessages.filter(
            (entry) => entry.portalVisible && entry.incidentReporterEmail?.toLowerCase() === user.email.toLowerCase(),
          );
        }
        setCommunications(incidentMessages);
      } catch (error) {
        if (mounted) setCommunicationError(error instanceof Error ? error.message : "Unable to load communications.");
      } finally {
        if (mounted) setCommunicationsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, user?.email, user?.role]);

  if (loading) return <p className="text-sm text-gray-600">Loading incident details...</p>;
  if (loadError) return <p className="text-sm font-medium text-red-600">{loadError}</p>;
  if (!incident) return <p className="text-sm text-gray-600">Incident not found.</p>;
  const isTechnician = user?.role === "staff";
  const isCustomer = user?.role === "customer";
  const canUpdateStatus = !isCustomer;
  const canAssignTeam = user?.role === "supervisor" || user?.role === "administrator";
  const canDeleteAttachments = user?.role === "staff" || user?.role === "supervisor" || user?.role === "administrator";
  const activityTabs = (isCustomer ? ["timeline", "communications", "attachments"] : ["timeline", "communications", "attachments", "notes"]) as const;

  const deadlineInfo = buildDeadlineInfo(incident, deadlineNow);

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
        {isCustomer ? "← Back to My Reports" : "← Back to Incidents"}
      </button>

      {isCustomer ? (
        <p className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Track your incident progress below. Status changes are handled by the response team.
        </p>
      ) : null}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{incident.id}</h1>
          <p className="text-base text-gray-700">{incident.type}</p>
          {isCustomer ? (
            <span className={`mt-2 inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${statusPill(incident.status)}`}>
              {incident.status}
            </span>
          ) : null}
        </div>
        {canUpdateStatus ? (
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
          {canAssignTeam ? (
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
          ) : null}
        </div>
        ) : null}
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          {actionError ? <p className="text-sm font-medium text-red-600">{actionError}</p> : null}
          {isTechnician && incident.assignedTo === user?.name && incident.status === "Assigned" ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
              Assignment alert: this incident is assigned to you. Please update status to In Progress.
            </p>
          ) : null}
          {isTechnician ? (
            <p
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                deadlineInfo.tone === "red"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : deadlineInfo.tone === "amber"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-blue-200 bg-blue-50 text-blue-700"
              }`}
            >
              Timer notification: {deadlineInfo.label}. Deadline at {deadlineInfo.dueAt || "N/A"}.
            </p>
          ) : null}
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
            {canUpdateStatus ? (
              <div className={`mt-4 grid gap-3 ${canAssignTeam ? "md:grid-cols-2" : "md:grid-cols-1"}`}>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as Incident["status"])}
                  className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
                >
                  {["Reported", "Verified", "Assigned", "In Progress", "Resolved", "Closed"].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                {canAssignTeam ? (
                  <input
                    value={teamName}
                    onChange={(event) => setTeamName(event.target.value)}
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
                    placeholder="Assign team (e.g. Team Alpha)"
                  />
                ) : null}
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-xs uppercase tracking-wide text-gray-500">Current Status</p>
                <span className={`mt-2 inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${statusPill(incident.status)}`}>
                  {incident.status}
                </span>
                <p className="mt-2 text-xs text-gray-600">Open the Timeline tab to follow progress updates.</p>
              </div>
            )}
            {canUpdateStatus && !canAssignTeam ? (
              <p className="mt-2 text-xs text-gray-500">Technician workflow uses status updates from this page.</p>
            ) : null}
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
                {activityTabs.map((item) => (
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
              <div className="space-y-4">
                {isTechnician ? (
                  <div className="space-y-3 rounded-lg border border-gray-200 p-4">
                    <div className="grid gap-3 md:grid-cols-2">
                      <label className="space-y-1 text-xs text-gray-600">
                        Delivery channel
                        <input value="Email" disabled className="h-10 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 text-sm text-gray-700" />
                      </label>
                      <label className="space-y-1 text-xs text-gray-600">
                        Send to
                        <select
                          value={recipientTarget}
                          onChange={(event) => setRecipientTarget(event.target.value as "SUPERVISOR" | "CUSTOMER" | "BOTH")}
                          className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                        >
                          <option value="SUPERVISOR">Supervisor only</option>
                          <option value="CUSTOMER">Customer only</option>
                          <option value="BOTH">Supervisor + Customer</option>
                        </select>
                      </label>
                    </div>
                    <textarea
                      value={communicationDraft}
                      onChange={(event) => setCommunicationDraft(event.target.value)}
                      placeholder="Write update for supervisor/customer..."
                      className="min-h-28 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
                    />
                    {communicationError ? <p className="text-sm font-medium text-red-600">{communicationError}</p> : null}
                    {communicationSuccess ? <p className="text-sm font-medium text-green-700">{communicationSuccess}</p> : null}
                    <button
                      type="button"
                      disabled={sendingCommunication || !communicationDraft.trim()}
                      onClick={async () => {
                        if (!communicationDraft.trim()) return;
                        try {
                          setSendingCommunication(true);
                          setCommunicationError("");
                          const sent = await sendCommunicationApi({
                            incident: incident.id,
                            channel: "Email",
                            recipient:
                              recipientTarget === "SUPERVISOR"
                                ? "Supervisor"
                                : recipientTarget === "BOTH"
                                  ? "Supervisor + Incident Reporter"
                                  : "Incident Reporter",
                            recipientTarget,
                            content: communicationDraft.trim(),
                          });
                          setCommunications((current) => [sent, ...current]);
                          setCommunicationSuccess(sent.status || "Message sent.");
                          setCommunicationDraft("");
                        } catch (error) {
                          setCommunicationError(error instanceof Error ? error.message : "Unable to send communication.");
                        } finally {
                          setSendingCommunication(false);
                        }
                      }}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {sendingCommunication ? "Sending..." : "Send Email Update"}
                    </button>
                  </div>
                ) : null}

                {isCustomer ? <p className="text-xs text-blue-700">Email updates sent to you for this incident also appear here in your portal.</p> : null}
                {communicationsLoading ? <p className="text-sm text-gray-500">Loading communication history...</p> : null}
                {!communicationsLoading && communications.length === 0 ? (
                  <p className="text-sm text-gray-600">No communications recorded for this incident yet.</p>
                ) : null}
                {communications.map((entry) => (
                  <article key={entry.id} className="rounded-lg border border-gray-200 p-3">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>{entry.type}</span>
                      <span>{entry.time}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-gray-900">To: {entry.recipient}</p>
                    <p className="text-xs text-blue-700">{entry.status}</p>
                    {entry.content ? <p className="mt-2 text-sm text-gray-700">{entry.content}</p> : null}
                  </article>
                ))}
              </div>
            ) : tab === "attachments" ? (
              incident.attachmentUrls && incident.attachmentUrls.length > 0 ? (
                <div className="space-y-3">
                  {attachmentError ? <p className="text-sm font-medium text-red-600">{attachmentError}</p> : null}
                  <div className="grid gap-3 md:grid-cols-2">
                  {incident.attachmentUrls.map((url) => {
                    const resolved = resolveAttachmentUrl(url);
                    const video = isVideoAttachment(url);
                    const filename = attachmentFilename(url);
                    return (
                      <article key={url} className="space-y-2 rounded-lg border border-gray-200 p-3">
                        {video ? (
                          <video controls className="h-52 w-full rounded-lg border border-gray-200 bg-black object-cover">
                            <source src={resolved} />
                            Your browser cannot play this video.
                          </video>
                        ) : (
                          <button type="button" onClick={() => setPreviewImageUrl(resolved)} className="w-full">
                            <img src={resolved} alt="Incident attachment" className="h-52 w-full rounded-lg border border-gray-200 object-cover" />
                          </button>
                        )}
                        <div className="flex items-center justify-between gap-3">
                          <a href={resolved} target="_blank" rel="noreferrer" className="text-xs font-medium text-blue-600 hover:underline">
                            Open attachment
                          </a>
                          {canDeleteAttachments ? (
                            <button
                              type="button"
                              disabled={deletingAttachment === url}
                              onClick={async () => {
                                if (!filename) return;
                                const approved = window.confirm("Delete this attachment from the incident?");
                                if (!approved) return;
                                try {
                                  setAttachmentError("");
                                  setDeletingAttachment(url);
                                  const updated = await deleteIncidentAttachmentApi(incident.id, filename);
                                  setIncident(updated);
                                } catch (error) {
                                  setAttachmentError(error instanceof Error ? error.message : "Unable to delete attachment.");
                                } finally {
                                  setDeletingAttachment("");
                                }
                              }}
                              className="text-xs font-medium text-red-600 disabled:opacity-70"
                            >
                              {deletingAttachment === url ? "Deleting..." : "Delete"}
                            </button>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
                </div>
              ) : (
                <p className="text-sm text-gray-600">No attachments uploaded yet.</p>
              )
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
      {previewImageUrl ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImageUrl("")}
          role="presentation"
        >
          <div className="max-h-[95vh] max-w-[95vw]" onClick={(event) => event.stopPropagation()} role="presentation">
            <button
              type="button"
              className="mb-2 rounded bg-white/90 px-3 py-1 text-xs font-semibold text-gray-900"
              onClick={() => setPreviewImageUrl("")}
            >
              Close
            </button>
            <img src={previewImageUrl} alt="Attachment preview" className="max-h-[88vh] max-w-[95vw] rounded-lg object-contain" />
          </div>
        </div>
      ) : null}
    </div>
  );
}
