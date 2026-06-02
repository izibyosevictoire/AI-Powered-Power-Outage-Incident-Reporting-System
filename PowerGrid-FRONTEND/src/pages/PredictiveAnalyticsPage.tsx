import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import { downloadBrandedPdf } from "../lib/pdfExport";
import { getAiModelStatusApi, getAssistantSummaryApi, getPredictiveApi } from "../lib/operationsApi";
import { btnPrimaryBlock, chartPrimary, chartWarning } from "../lib/brandConfig";

export function PredictiveAnalyticsPage() {
  const [forecastData, setForecastData] = useState<{ period: string; historical: number | null; predicted: number | null }[]>([]);
  const [riskAreas, setRiskAreas] = useState<{ area: string; risk: "High" | "Medium" | "Low"; probability: number; factor: string }[]>([]);
  const [equipmentRisk, setEquipmentRisk] = useState<{ equipment: string; location: string; risk: number; maintenance: string }[]>([]);
  const [horizon, setHorizon] = useState("4");
  const [scenario, setScenario] = useState<"Baseline" | "High Rainfall" | "High Demand">("Baseline");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assistantSummary, setAssistantSummary] = useState("");
  const [assistantRecommendations, setAssistantRecommendations] = useState<string[]>([]);
  const [modelStatus, setModelStatus] = useState<{ mode: string; modelNames: string[]; message?: string }>({
    mode: "unknown",
    modelNames: [],
  });
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const payload = await getPredictiveApi();
        if (!mounted) return;
        setForecastData(payload.forecastData);
        setRiskAreas(payload.riskAreas);
        setEquipmentRisk(payload.equipmentRisk);
        setAssistantSummary(payload.summary?.narrative ?? "");
        setAssistantRecommendations(payload.summary?.recommendations ?? []);
        try {
          const assistant = await getAssistantSummaryApi();
          if (!mounted) return;
          setAssistantSummary(assistant.summary);
          setAssistantRecommendations(assistant.recommendations);
        } catch {
          // Keep predictive summary fallback when assistant endpoint is unavailable.
        }
        try {
          const status = await getAiModelStatusApi();
          if (!mounted) return;
          setModelStatus({
            mode: status.mode,
            modelNames: status.models.map((m) => m.name),
            message: status.message,
          });
        } catch {
          // Keep page functional even if model status endpoint is unavailable.
        }
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load predictive analytics.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const scenarioFactor = scenario === "High Rainfall" ? 1.18 : scenario === "High Demand" ? 1.1 : 1;
  const adjustedForecast = useMemo(
    () =>
      forecastData.map((row) => ({
        ...row,
        predicted: row.predicted == null ? null : Math.round(row.predicted * scenarioFactor),
      })),
    [forecastData, scenarioFactor],
  );
  const visibleForecast = useMemo(() => {
    const horizonWeeks = Number(horizon);
    return adjustedForecast.slice(0, 4 + horizonWeeks);
  }, [adjustedForecast, horizon]);

  const adjustedRiskAreas = useMemo(
    () =>
      riskAreas.map((area) => {
        const adjustedProbability = Math.min(99, Math.round(area.probability * scenarioFactor));
        return {
          ...area,
          probability: adjustedProbability,
          risk: adjustedProbability >= 75 ? "High" : adjustedProbability >= 50 ? "Medium" : "Low",
        };
      }),
    [riskAreas, scenarioFactor],
  );

  const adjustedEquipmentRisk = useMemo(
    () =>
      equipmentRisk.map((item) => ({
        ...item,
        risk: Math.min(99, Math.round(item.risk * (scenario === "High Demand" ? 1.12 : scenario === "High Rainfall" ? 1.06 : 1))),
      })),
    [equipmentRisk, scenario],
  );

  const recommendationsPagination = usePagination(assistantRecommendations, 5);
  const riskAreasPagination = usePagination(adjustedRiskAreas, 6);
  const equipmentPagination = usePagination(adjustedEquipmentRisk, 6);

  async function exportPredictionReport() {
    try {
      setExporting(true);
      const lines = [
        `Scenario: ${scenario}`,
        `Forecast horizon: ${horizon} weeks`,
        `AI mode: ${modelStatus.mode}`,
        modelStatus.modelNames.length > 0 ? `Models: ${modelStatus.modelNames.join(", ")}` : "",
        "",
        "Outage forecast:",
        ...visibleForecast.map(
          (row) =>
            `${row.period}: historical=${row.historical ?? "n/a"}, predicted=${row.predicted ?? "n/a"}`,
        ),
        "",
        "High-risk areas:",
        ...adjustedRiskAreas.map((area) => `${area.area} | ${area.risk} | ${area.probability}% | ${area.factor}`),
        "",
        "Equipment risk:",
        ...adjustedEquipmentRisk.map(
          (item) => `${item.equipment} | ${item.location} | risk ${item.risk}% | maintenance ${item.maintenance}`,
        ),
        "",
        "Assistant summary:",
        assistantSummary || "N/A",
        "",
        "Recommendations:",
        ...(assistantRecommendations.length > 0 ? assistantRecommendations : ["None"]),
      ].filter(Boolean);

      await downloadBrandedPdf("predictive-analytics-report.pdf", "Predictive Analytics Report", lines, {
        reportSubtitle: "Forecast, risk areas, and AI operational recommendations",
      });
    } catch (exportError) {
      alert(exportError instanceof Error ? exportError.message : "Unable to export report.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Predictive Analytics"
        subtitle="Forecast outage risk, identify vulnerable assets, and support preventive operational planning."
      />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <SurfaceCard title="Outage Forecast (Historical vs Predicted)">
          {error ? <p className="mb-3 text-sm font-medium text-red-600">{error}</p> : null}
          {loading ? <p className="text-sm text-gray-600">Loading predictive analytics...</p> : null}
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="period" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="historical" stroke={chartPrimary} strokeWidth={2} name="Historical" />
                <Line type="monotone" dataKey="predicted" stroke={chartWarning} strokeWidth={2} strokeDasharray="5 5" name="Predicted" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Prediction Controls">
          <div className="space-y-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Forecast Horizon</label>
              <select
                value={horizon}
                onChange={(event) => setHorizon(event.target.value)}
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
              >
                <option value="4">Next 4 weeks</option>
                <option value="8">Next 8 weeks</option>
                <option value="12">Next 12 weeks</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Scenario</label>
              <select
                value={scenario}
                onChange={(event) => setScenario(event.target.value as "Baseline" | "High Rainfall" | "High Demand")}
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm"
              >
                <option value="Baseline">Baseline</option>
                <option value="High Rainfall">High Rainfall</option>
                <option value="High Demand">High Demand</option>
              </select>
            </div>
            <button disabled className={btnPrimaryBlock}>
              Forecast Auto-Recalculated
            </button>
            <button
              type="button"
              onClick={() => void exportPredictionReport()}
              disabled={exporting || loading}
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 disabled:opacity-60"
            >
              {exporting ? "Exporting..." : "Export Prediction Results (PDF)"}
            </button>
          </div>
        </SurfaceCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SurfaceCard title="AI Operations Assistant">
          {assistantSummary ? <p className="text-sm text-gray-700">{assistantSummary}</p> : <p className="text-sm text-gray-600">No assistant summary available yet.</p>}
          <p className="mt-2 text-xs text-gray-500">
            AI mode: <span className="font-semibold text-gray-700">{modelStatus.mode}</span>
          </p>
          {modelStatus.modelNames.length > 0 ? (
            <p className="mt-1 text-xs text-gray-500">Loaded models: {modelStatus.modelNames.join(", ")}</p>
          ) : null}
          {modelStatus.message ? <p className="mt-1 text-xs text-amber-700">{modelStatus.message}</p> : null}
          {assistantRecommendations.length > 0 ? (
            <div className="mt-3 space-y-2">
              {recommendationsPagination.paginatedItems.map((item) => (
                <p key={item} className="rounded-lg border border-blue-100 bg-[#EAF3FC] px-3 py-2 text-xs text-[#003F7D]">
                  {item}
                </p>
              ))}
              <ListPagination
                page={recommendationsPagination.page}
                totalPages={recommendationsPagination.totalPages}
                totalItems={recommendationsPagination.totalItems}
                pageSize={recommendationsPagination.pageSize}
                onPageChange={recommendationsPagination.setPage}
              />
            </div>
          ) : null}
        </SurfaceCard>

        <SurfaceCard title="High-Risk Areas">
          <div className="space-y-3">
            {riskAreasPagination.paginatedItems.map((area) => (
              <div key={area.area} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-gray-900">{area.area}</p>
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      area.risk === "High"
                        ? "bg-red-100 text-red-700"
                        : area.risk === "Medium"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-[#EAF3FC] text-[#003F7D]"
                    }`}
                  >
                    {area.risk}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-700">Outage probability: {area.probability}%</p>
                <p className="mt-1 text-xs text-gray-500">{area.factor}</p>
              </div>
            ))}
            <ListPagination
              page={riskAreasPagination.page}
              totalPages={riskAreasPagination.totalPages}
              totalItems={riskAreasPagination.totalItems}
              pageSize={riskAreasPagination.pageSize}
              onPageChange={riskAreasPagination.setPage}
            />
          </div>
        </SurfaceCard>

        <SurfaceCard title="Equipment Risk Ranking">
          <div className="space-y-3">
            {equipmentPagination.paginatedItems.map((item) => (
              <div key={item.equipment} className="rounded-lg border border-gray-200 p-4">
                <p className="font-semibold text-gray-900">{item.equipment}</p>
                <p className="mt-1 text-sm text-gray-600">{item.location}</p>
                <div className="mt-2 h-2 rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-red-500" style={{ width: `${item.risk}%` }} />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Risk score: {item.risk}% · Next maintenance: {item.maintenance}
                </p>
              </div>
            ))}
            <ListPagination
              page={equipmentPagination.page}
              totalPages={equipmentPagination.totalPages}
              totalItems={equipmentPagination.totalItems}
              pageSize={equipmentPagination.pageSize}
              onPageChange={equipmentPagination.setPage}
            />
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
