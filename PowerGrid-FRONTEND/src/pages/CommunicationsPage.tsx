import { useEffect, useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { getCommunicationsApi, sendCommunicationApi, type CommunicationItem } from "../lib/operationsApi";

export function CommunicationsPage() {
  const [draft, setDraft] = useState("");
  const [incident, setIncident] = useState("");
  const [recipientTarget, setRecipientTarget] = useState<"SUPERVISOR" | "CUSTOMER" | "BOTH">("CUSTOMER");
  const [templates, setTemplates] = useState<string[]>([]);
  const [history, setHistory] = useState<CommunicationItem[]>([]);
  const [incidentOptions, setIncidentOptions] = useState<
    { id: string; label: string; reporterName: string; reporterEmail?: string | null; supervisorEmail: string }[]
  >([]);
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const response = await getCommunicationsApi();
        if (!mounted) return;
        setTemplates(response.templates);
        setHistory(response.history);
        setIncidentOptions(response.incidentOptions);
        if (response.incidentOptions[0]) setIncident(response.incidentOptions[0].id);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load communications data.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedIncident = incidentOptions.find((option) => option.id === incident) ?? null;
  const customerEmailValue = selectedIncident?.reporterEmail?.trim() || "";
  const customerEmail = customerEmailValue || "No customer email";
  const supervisorEmail = selectedIncident?.supervisorEmail || "supervisor@powergrid.rw";
  const recipientLabel =
    recipientTarget === "SUPERVISOR"
      ? "Supervisor only"
      : recipientTarget === "BOTH"
        ? "Supervisor + Customer"
        : "Customer only";
  const recipientEmails =
    recipientTarget === "SUPERVISOR"
      ? [supervisorEmail]
      : recipientTarget === "BOTH"
        ? [supervisorEmail, ...(customerEmailValue ? [customerEmailValue] : [])]
        : customerEmailValue
          ? [customerEmailValue]
          : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Customer Communications" subtitle="Send updates and manage customer notifications." />

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <SurfaceCard title="Compose Message">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <select value={incident} onChange={(event) => setIncident(event.target.value)} className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700">
                {incidentOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <select
                value={recipientTarget}
                onChange={(event) => setRecipientTarget(event.target.value as "SUPERVISOR" | "CUSTOMER" | "BOTH")}
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              >
                <option value="CUSTOMER">Customer only</option>
                <option value="SUPERVISOR">Supervisor only</option>
                <option value="BOTH">Supervisor + Customer</option>
              </select>
            </div>
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">
              <p className="font-semibold">Channel: Email</p>
              <p>
                Selected target: {recipientLabel}
                {selectedIncident ? ` for ${selectedIncident.id}` : ""}
              </p>
              <p className="mt-1 text-xs">Customer: {selectedIncident ? `${selectedIncident.reporterName} (${customerEmail})` : "Select an incident."}</p>
              <p className="text-xs">Supervisor: {supervisorEmail}</p>
              <p className="mt-1 text-xs">Will send to: {recipientEmails.length ? recipientEmails.join(", ") : "No valid email address for selected target"}</p>
            </div>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Type your message..."
              className="min-h-36 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700"
            />
            <p className="text-xs text-gray-500">{draft.length} characters</p>
            {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  if (!draft.trim()) return;
                  setIsSending(true);
                  try {
                    const message = await sendCommunicationApi({
                      incident: incident || "N/A",
                      channel: "Email",
                      recipient: recipientTarget === "SUPERVISOR" ? "Supervisor" : recipientTarget === "BOTH" ? "Supervisor + Incident Reporter" : "Incident Reporter",
                      recipientTarget,
                      content: draft,
                    });
                    setHistory((current) => [message, ...current]);
                    setError("");
                    setDraft("");
                  } catch (sendError) {
                    setError(sendError instanceof Error ? sendError.message : "Unable to send message.");
                  } finally {
                    setIsSending(false);
                  }
                }}
                disabled={isSending || !incident}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSending ? "Sending..." : "Send Message"}
              </button>
              <button
                onClick={() => setPreview(draft || "Message preview is empty.")}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700"
              >
                Preview
              </button>
            </div>
            {preview ? <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">{preview}</div> : null}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Sent Messages">
          <div className="space-y-3">
            {history.length === 0 ? <p className="text-sm text-gray-600">No sent messages yet.</p> : null}
            {history.map((item) => (
              <article key={item.id} className="rounded-lg border border-gray-200 p-3">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{item.type}</span>
                  <span>{item.time}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-gray-900">{item.incident}</p>
                <p className="text-xs text-gray-600">To: {item.recipient}</p>
                <p className="mt-1 text-xs text-blue-700">{item.status}</p>
                {item.content ? <p className="mt-2 text-sm text-gray-700">{item.content}</p> : null}
              </article>
            ))}
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Templates">
        <div className="grid gap-3 md:grid-cols-3">
          {templates.map((template) => (
            <button
              key={template}
              type="button"
              onClick={() => setDraft(template)}
              className="rounded-lg border border-gray-200 p-3 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
            >
              {template}
            </button>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
