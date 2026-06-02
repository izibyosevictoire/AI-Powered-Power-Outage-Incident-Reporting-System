import { useEffect, useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { SurfaceCard } from "../components/common/SurfaceCard";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAnalyticsApi } from "../lib/operationsApi";
import { downloadBrandedPdf } from "../lib/pdfExport";
import { chartColors, chartPrimary, chartSuccess, chartWarning } from "../lib/brandConfig";
import type { StatCardItem } from "../types/app";

const PIE_COLORS = [...chartColors];

export function AnalyticsPage() {
  const [kpis, setKpis] = useState<StatCardItem[]>([]);
  const [incidentVolume, setIncidentVolume] = useState<{ day: string; reported: number; resolved: number }[]>([]);
  const [incidentTypes, setIncidentTypes] = useState<{ name: string; value: number; color: string }[]>([]);
  const [districtBars, setDistrictBars] = useState<{ name: string; value: number }[]>([]);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getAnalyticsApi();
        if (!mounted) return;
        setKpis(data.kpis);
        setIncidentVolume(data.incidentVolume);
        setDistrictBars(data.districtBars);
        setIncidentTypes(data.incidentTypes.map((entry, index) => ({ ...entry, color: PIE_COLORS[index % PIE_COLORS.length] })));
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load analytics data.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function exportAnalyticsReport() {
    try {
      setExporting(true);
      const lines = [
        "Key performance indicators:",
        ...kpis.map((item) => `${item.title}: ${item.value} (${item.hint})`),
        "",
        "Incident volume:",
        ...incidentVolume.map((row) => `${row.day}: reported ${row.reported}, resolved ${row.resolved}`),
        "",
        "Incident types:",
        ...incidentTypes.map((row) => `${row.name}: ${row.value}`),
        "",
        "Incidents by district:",
        ...districtBars.map((row) => `${row.name}: ${row.value}`),
      ];
      await downloadBrandedPdf("analytics-report.pdf", "Analytics & Performance Report", lines, {
        reportSubtitle: "Incident volume, distribution, and district performance summary",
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
        title="Analytics & Reports"
        subtitle="Comprehensive incident analytics and performance metrics."
        actions={
          <button
            type="button"
            onClick={() => void exportAnalyticsReport()}
            disabled={exporting}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {exporting ? "Exporting..." : "Export Report (PDF)"}
          </button>
        }
      />
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <StatCard key={item.title} item={item} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SurfaceCard title="Incident Volume">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incidentVolume}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="reported" fill={chartPrimary} radius={[4, 4, 0, 0]} name="Reported" />
                <Bar dataKey="resolved" fill={chartSuccess} radius={[4, 4, 0, 0]} name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Incident Type Distribution">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={incidentTypes}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={92}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {incidentTypes.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Incidents by District">
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={districtBars}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill={chartWarning} radius={[4, 4, 0, 0]} name="Incidents" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SurfaceCard>
    </div>
  );
}
