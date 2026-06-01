import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import { getAiClassificationApi, saveClassificationOverrideApi, type ClassificationQueueItem } from "../lib/operationsApi";

const COLORS = ["#2563eb", "#f59e0b", "#ef4444", "#8b5cf6", "#3b82f6", "#10b981", "#14b8a6"];

export function AIClassificationPage() {
  const [queue, setQueue] = useState<ClassificationQueueItem[]>([]);
  const [distribution, setDistribution] = useState<{ name: string; value: number; color: string }[]>([]);
  const [modelPerformance, setModelPerformance] = useState<{ week: string; precision: number; recall: number }[]>([]);
  const [selectedIncident, setSelectedIncident] = useState("");
  const [overrideType, setOverrideType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const payload = await getAiClassificationApi();
        if (!mounted) return;
        setQueue(payload.queue);
        setModelPerformance(payload.modelPerformance);
        setDistribution(payload.distribution.map((item, idx) => ({ ...item, color: COLORS[idx % COLORS.length] })));
        if (payload.queue.length > 0) {
          setSelectedIncident(payload.queue[0].id);
        }
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load AI classification data.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const active = useMemo(() => queue.find((item) => item.id === selectedIncident) ?? queue[0], [queue, selectedIncident]);
  const queuePagination = usePagination(queue, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Incident Classification"
        subtitle="Automated categorization, confidence scoring, and manual override workflow."
      />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <SurfaceCard title="Classification Queue" subtitle="Review model outputs before dispatch and triage decisions.">
          {error ? <p className="mb-3 text-sm font-medium text-red-600">{error}</p> : null}
          {loading ? <p className="text-sm text-gray-600">Loading classification queue...</p> : null}
          {!loading && queue.length === 0 ? <p className="text-sm text-gray-600">No incidents available for AI classification.</p> : null}
          <div className="space-y-3">
            {queuePagination.paginatedItems.map((incident) => (
              <button
                key={incident.id}
                type="button"
                onClick={() => setSelectedIncident(incident.id)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  selectedIncident === incident.id ? "border-blue-300 bg-blue-50" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-gray-900">{incident.id}</p>
                  <p className="text-xs font-medium text-gray-600">
                    Confidence {(incident.confidence * 100).toFixed(0)}%
                  </p>
                </div>
                <p className="mt-1 text-sm text-gray-700">{incident.effectiveType}</p>
                <p className="mt-1 text-xs text-gray-600 line-clamp-2">{incident.text}</p>
              </button>
            ))}
            <ListPagination
              page={queuePagination.page}
              totalPages={queuePagination.totalPages}
              totalItems={queuePagination.totalItems}
              pageSize={queuePagination.pageSize}
              onPageChange={queuePagination.setPage}
            />
          </div>
        </SurfaceCard>

        <SurfaceCard title="Classification Result">
          {!active ? <p className="text-sm text-gray-600">Select an incident to view AI result.</p> : null}
          {active ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">Incident</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">{active.id}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">Predicted Type</p>
              <p className="mt-1 text-sm text-gray-900">{active.predictedType}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">Effective Type</p>
              <p className="mt-1 text-sm text-gray-900">{active.effectiveType}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">Priority</p>
              <p className="mt-1 text-sm text-gray-900">{active.priority}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">Probable Cause</p>
              <p className="mt-1 text-sm text-gray-900">{active.probableCause}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">ETA Prediction</p>
              <p className="mt-1 text-sm text-gray-900">{active.etaMinutes} min</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">SLA Breach Risk</p>
              <p className="mt-1 text-sm text-gray-900">{active.slaBreachRiskPct}%</p>
            </div>

            <div>
              <div className="flex justify-between text-sm text-gray-700">
                <span>Confidence Score</span>
                <span>{(active.confidence * 100).toFixed(0)}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-gray-200">
                <div className="h-full rounded-full bg-blue-500" style={{ width: `${active.confidence * 100}%` }} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Manual Override</label>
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
                disabled={saving}
                onClick={async () => {
                  if (!active) return;
                  try {
                    setSaving(true);
                    setSaveMessage("");
                    const response = await saveClassificationOverrideApi({
                      incidentId: active.id,
                      overrideType,
                    });
                    setSaveMessage(response.message);
                    const refreshed = await getAiClassificationApi();
                    setQueue(refreshed.queue);
                    setDistribution(refreshed.distribution.map((item, idx) => ({ ...item, color: COLORS[idx % COLORS.length] })));
                    setModelPerformance(refreshed.modelPerformance);
                  } catch (saveError) {
                    setSaveMessage(saveError instanceof Error ? saveError.message : "Unable to save override.");
                  } finally {
                    setSaving(false);
                  }
                }}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
              >
                {saving ? "Saving..." : "Save Classification Decision"}
              </button>
            </div>
          </div>
          ) : null}
        </SurfaceCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SurfaceCard title="Incident Type Distribution">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={95}>
                  {distribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Model Performance Trend">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="week" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="precision" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="recall" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
