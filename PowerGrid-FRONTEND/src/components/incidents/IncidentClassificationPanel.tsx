import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  getAiClassificationApi,
  saveClassificationOverrideApi,
  type ClassificationQueueItem,
} from "../../lib/operationsApi";

type IncidentClassificationPanelProps = {
  incidentId: string;
};

export function IncidentClassificationPanel({ incidentId }: IncidentClassificationPanelProps) {
  const [item, setItem] = useState<ClassificationQueueItem | null>(null);
  const [overrideType, setOverrideType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setLoading(true);
      setError("");
      const payload = await getAiClassificationApi();
      const match = payload.queue.find((row) => row.id === incidentId) ?? null;
      setItem(match);
      if (match?.overridden) {
        setOverrideType(match.effectiveType);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load AI classification.");
      setItem(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [incidentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin text-[#005BAA]" />
        Loading AI classification…
      </div>
    );
  }

  if (error) {
    return <p className="text-sm font-medium text-red-600">{error}</p>;
  }

  if (!item) {
    return (
      <p className="rounded-lg border border-dashed border-blue-100 bg-[#EAF3FC]/70 px-4 py-6 text-sm text-gray-600">
        No AI classification is available for this incident yet. It may still be processing or was reported before AI
        analysis was enabled.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Predicted type</p>
            <p className="mt-1 text-sm font-medium text-gray-900">{item.predictedType}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Effective type</p>
            <p className="mt-1 text-sm font-medium text-gray-900">{item.effectiveType}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Priority</p>
            <p className="mt-1 text-sm text-gray-900">{item.priority}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">Probable cause</p>
            <p className="mt-1 text-sm text-gray-900">{item.probableCause}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">ETA prediction</p>
            <p className="mt-1 text-sm text-gray-900">{item.etaMinutes} min</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-500">SLA breach risk</p>
            <p className="mt-1 text-sm text-gray-900">{item.slaBreachRiskPct}%</p>
          </div>
        </div>
        {item.text ? (
          <div className="mt-4 border-t border-gray-100 pt-3">
            <p className="text-xs uppercase tracking-wide text-gray-500">Source text</p>
            <p className="mt-1 text-sm text-gray-700">{item.text}</p>
          </div>
        ) : null}
      </div>

      <div>
        <div className="flex justify-between text-sm text-gray-700">
          <span>Confidence score</span>
          <span>{(item.confidence * 100).toFixed(0)}%</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-gray-200">
          <div className="h-full rounded-full bg-[#005BAA]" style={{ width: `${item.confidence * 100}%` }} />
        </div>
      </div>

      <div className="space-y-2 rounded-lg border border-blue-100 bg-[#F8FBFF] p-4">
        <label className="text-sm font-medium text-gray-700">Manual override</label>
        <select
          value={overrideType}
          onChange={(event) => setOverrideType(event.target.value)}
          className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
        >
          <option value="">No override</option>
          <option value="Power Outage">Power Outage</option>
          <option value="Voltage Fluctuation">Voltage Fluctuation</option>
          <option value="Line Fault">Line Fault</option>
          <option value="Transformer Issue">Transformer Issue</option>
          <option value="Meter Issue">Meter Issue</option>
        </select>
        {saveMessage ? <p className="text-xs text-green-700">{saveMessage}</p> : null}
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            try {
              setSaving(true);
              setSaveMessage("");
              const response = await saveClassificationOverrideApi({ incidentId, overrideType });
              setSaveMessage(response.message);
              await load();
            } catch (saveError) {
              setSaveMessage(saveError instanceof Error ? saveError.message : "Unable to save override.");
            } finally {
              setSaving(false);
            }
          }}
          className="rounded-lg bg-[#005BAA] px-4 py-2 text-sm font-semibold text-white disabled:opacity-70"
        >
          {saving ? "Saving…" : "Save classification decision"}
        </button>
      </div>
    </div>
  );
}
