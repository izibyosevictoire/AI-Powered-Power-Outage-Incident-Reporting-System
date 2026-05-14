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
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";

const forecastData = [
  { period: "W1", historical: 85, predicted: null },
  { period: "W2", historical: 92, predicted: null },
  { period: "W3", historical: 78, predicted: null },
  { period: "W4", historical: 88, predicted: null },
  { period: "W5", historical: null, predicted: 82 },
  { period: "W6", historical: null, predicted: 95 },
  { period: "W7", historical: null, predicted: 89 },
  { period: "W8", historical: null, predicted: 91 },
];

const riskAreas = [
  { area: "Gasabo - Kimironko", risk: "High", probability: 85, factor: "Aging infrastructure + rain forecast" },
  { area: "Musanze - Downtown", risk: "High", probability: 78, factor: "Transformer stress trend" },
  { area: "Kicukiro - Gikondo", risk: "Medium", probability: 62, factor: "Demand spikes at peak hours" },
  { area: "Nyarugenge - CBD", risk: "Low", probability: 28, factor: "Recent preventive maintenance" },
];

const equipmentRisk = [
  { equipment: "Transformer T-1045", location: "Kimironko", risk: 92, maintenance: "Overdue" },
  { equipment: "Distribution Line DL-234", location: "Remera", risk: 78, maintenance: "2 weeks" },
  { equipment: "Transformer T-892", location: "Gikondo", risk: 65, maintenance: "1 month" },
];

export function PredictiveAnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Predictive Analytics"
        subtitle="Forecast outage risk, identify vulnerable assets, and support preventive operational planning."
      />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <SurfaceCard title="Outage Forecast (Historical vs Predicted)">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecastData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="period" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="historical" stroke="#2563eb" strokeWidth={2} name="Historical" />
                <Line type="monotone" dataKey="predicted" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 5" name="Predicted" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Prediction Controls">
          <div className="space-y-3">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Forecast Horizon</label>
              <select className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                <option>Next 4 weeks</option>
                <option>Next 8 weeks</option>
                <option>Next 12 weeks</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Scenario</label>
              <select className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                <option>Baseline</option>
                <option>High Rainfall</option>
                <option>High Demand</option>
              </select>
            </div>
            <button className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
              Recalculate Forecast
            </button>
            <button className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700">
              Export Prediction Results
            </button>
          </div>
        </SurfaceCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SurfaceCard title="High-Risk Areas">
          <div className="space-y-3">
            {riskAreas.map((area) => (
              <div key={area.area} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-gray-900">{area.area}</p>
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      area.risk === "High"
                        ? "bg-red-100 text-red-700"
                        : area.risk === "Medium"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {area.risk}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-700">Outage probability: {area.probability}%</p>
                <p className="mt-1 text-xs text-gray-500">{area.factor}</p>
              </div>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Equipment Risk Ranking">
          <div className="space-y-3">
            {equipmentRisk.map((item) => (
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
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
