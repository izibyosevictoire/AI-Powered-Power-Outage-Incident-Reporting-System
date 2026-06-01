import { useEffect, useState } from "react";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import { getRcaApi, type RcaDetailPayload, type RcaIncidentItem, type RcaTrendItem } from "../lib/operationsApi";

export function RootCauseAnalysisPage() {
  const [incidents, setIncidents] = useState<RcaIncidentItem[]>([]);
  const [trends, setTrends] = useState<RcaTrendItem[]>([]);
  const [detail, setDetail] = useState<RcaDetailPayload | null>(null);
  const [selectedIncident, setSelectedIncident] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const payload = await getRcaApi();
        if (!mounted) return;
        setIncidents(payload.incidents);
        setTrends(payload.trends);
        setDetail(payload.detail);
        const initial = payload.detail?.incidentId || payload.incidents[0]?.id || "";
        setSelectedIncident(initial);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load root cause analysis.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedIncident) return;
    let mounted = true;
    (async () => {
      try {
        const payload = await getRcaApi(selectedIncident);
        if (!mounted) return;
        setDetail(payload.detail);
        setTrends(payload.trends);
      } catch {
        // keep previous detail on transient errors
      }
    })();
    return () => {
      mounted = false;
    };
  }, [selectedIncident]);

  const incidentsPagination = usePagination(incidents, 8);
  const trendsPagination = usePagination(trends, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Root Cause Analysis"
        subtitle="Document investigation outcomes, evidence, corrective actions, and preventive recommendations."
      />

      {error ? <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {loading ? <p className="text-sm text-gray-500">Loading root cause analysis...</p> : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_2fr]">
        <SurfaceCard title="Incident Selection">
          <div className="space-y-2">
            {incidentsPagination.paginatedItems.map((incident) => (
              <button
                key={incident.id}
                type="button"
                onClick={() => setSelectedIncident(incident.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  incident.id === selectedIncident ? "border-blue-300 bg-blue-50" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <p className="font-semibold text-gray-900">{incident.id}</p>
                <p className="mt-1 text-sm text-gray-700">{incident.type}</p>
                <p className="text-xs text-gray-500">
                  {incident.location} · {incident.status}
                </p>
              </button>
            ))}
            <ListPagination
              page={incidentsPagination.page}
              totalPages={incidentsPagination.totalPages}
              totalItems={incidentsPagination.totalItems}
              pageSize={incidentsPagination.pageSize}
              onPageChange={incidentsPagination.setPage}
            />
            {!loading && incidents.length === 0 ? (
              <p className="text-sm text-gray-500">No incidents available for analysis yet.</p>
            ) : null}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Investigation Form">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">Root Cause Category</label>
              <select
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
                value={detail?.category ?? ""}
                readOnly
              >
                <option>{detail?.category ?? "Operational"}</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">Investigation Summary</label>
              <textarea
                className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                value={detail?.investigationSummary ?? ""}
                readOnly
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">Contributing Factors</label>
              <textarea
                className="min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                value={detail?.contributingFactors ?? ""}
                readOnly
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Corrective Action</label>
              <textarea className="min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" value={detail?.correctiveAction ?? ""} readOnly />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Preventive Recommendation</label>
              <textarea
                className="min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                value={detail?.preventiveRecommendation ?? ""}
                readOnly
              />
            </div>
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Root Cause Trend Snapshot">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {trendsPagination.paginatedItems.map((item) => (
            <div key={item.cause} className="rounded-lg border border-gray-200 p-4">
              <p className="text-sm font-medium text-gray-900">{item.cause}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{item.count}</p>
              <p className="text-xs text-gray-500">Incidents this period</p>
            </div>
          ))}
          <div className="md:col-span-2 lg:col-span-3">
            <ListPagination
              page={trendsPagination.page}
              totalPages={trendsPagination.totalPages}
              totalItems={trendsPagination.totalItems}
              pageSize={trendsPagination.pageSize}
              onPageChange={trendsPagination.setPage}
            />
          </div>
          {!loading && trends.length === 0 ? <p className="text-sm text-gray-500">Trend data will appear once incidents are recorded.</p> : null}
        </div>
      </SurfaceCard>
    </div>
  );
}
