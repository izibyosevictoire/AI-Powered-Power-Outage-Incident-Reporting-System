import { useEffect, useMemo, useState } from "react";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { StatCard } from "../components/common/StatCard";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { btnPrimary, btnPrimaryCompact, presetButtonClass, presetCustomBadgeClass, tabButtonClass, chartPrimary } from "../lib/brandConfig";
import { downloadCsv } from "../lib/csvExport";
import { downloadBrandedPdf } from "../lib/pdfExport";
import { getOverallReportsApi, type OverallReportsPayload, type ReportSection } from "../lib/operationsApi";

type ReportTab = "incidents" | "operations" | "technicians" | "regions";
type TimelinePreset = "last7" | "last30" | "thisMonth" | "custom";

const TABS: { id: ReportTab; label: string }[] = [
  { id: "incidents", label: "Incidents Reported" },
  { id: "operations", label: "Operations" },
  { id: "technicians", label: "Technicians" },
  { id: "regions", label: "Regions & Categories" },
];

function formatGeneratedAt(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function toInputDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function breakdownToLines(title: string, rows: { name: string; value: number }[] = []) {
  if (rows.length === 0) return [`${title}: no data`];
  return [title, ...rows.map((row) => `  ${row.name}: ${row.value}`)];
}

function sectionToPdfLines(section: ReportSection) {
  const lines = [
    section.title,
    section.summary,
    "",
    "Key metrics:",
    ...section.kpis.map((item) => `  ${item.title}: ${item.value} (${item.hint})`),
    "",
    ...breakdownToLines("By status", section.byStatus),
    "",
    ...breakdownToLines("By priority", section.byPriority),
    "",
    ...breakdownToLines("By category", section.byCategory),
    "",
    ...breakdownToLines("By district", section.byDistrict),
    "",
    ...breakdownToLines("By region", section.byRegion),
    "",
    ...breakdownToLines("Team workload", section.teamWorkload),
  ];

  if (section.records && section.records.length > 0) {
    lines.push("", "Detailed records:");
    for (const row of section.records.slice(0, 20)) {
      lines.push(`  ${Object.entries(row).map(([key, value]) => `${key}=${value}`).join(", ")}`);
    }
  }

  if (section.dispatchRecords && section.dispatchRecords.length > 0) {
    lines.push("", "Dispatch records:");
    for (const row of section.dispatchRecords.slice(0, 20)) {
      lines.push(`  ${Object.entries(row).map(([key, value]) => `${key}=${value}`).join(", ")}`);
    }
  }

  if (section.districtCategoryMatrix && section.districtCategoryMatrix.length > 0) {
    lines.push("", "District / category matrix:");
    for (const row of section.districtCategoryMatrix) {
      lines.push(`  ${row.district} | ${row.category}: ${row.count}`);
    }
  }

  return lines;
}

function BreakdownChart({ title, data }: { title: string; data: { name: string; value: number }[] }) {
  if (data.length === 0) {
    return (
      <SurfaceCard title={title}>
        <p className="text-sm text-gray-600">No data available for this report section.</p>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard title={title}>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill={chartPrimary} radius={[4, 4, 0, 0]} name="Count" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </SurfaceCard>
  );
}

function RecordsTable({
  title,
  columns,
  rows,
}: {
  title: string;
  columns: { key: string; label: string }[];
  rows: Record<string, string | number>[];
}) {
  const pagination = usePagination(rows, 8);

  return (
    <SurfaceCard title={title}>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-600">No records available.</p>
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                  {columns.map((column) => (
                    <th key={column.key} className="px-3 py-2 font-medium">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagination.paginatedItems.map((row, index) => (
                  <tr key={`${title}-${pagination.page}-${index}`} className="border-b border-gray-100">
                    {columns.map((column) => (
                      <td key={column.key} className="px-3 py-2 text-gray-700">
                        {String(row[column.key] ?? "—")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ListPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
          />
        </div>
      )}
    </SurfaceCard>
  );
}

export function ReportsPage() {
  const today = new Date();
  const defaultEnd = toInputDate(today);
  const defaultStartDate = new Date(today);
  defaultStartDate.setDate(defaultStartDate.getDate() - 29);
  const defaultStart = toInputDate(defaultStartDate);

  const [data, setData] = useState<OverallReportsPayload | null>(null);
  const [tab, setTab] = useState<ReportTab>("incidents");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [preset, setPreset] = useState<TimelinePreset>("last30");

  async function loadReports(fromDate: string, toDate: string) {
    try {
      setLoading(true);
      setError("");
      const payload = await getOverallReportsApi({ startDate: fromDate, endDate: toDate });
      setData(payload);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReports(startDate, endDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyPreset(nextPreset: Exclude<TimelinePreset, "custom">) {
    const now = new Date();
    const end = toInputDate(now);
    let start = end;
    if (nextPreset === "last7") {
      const date = new Date(now);
      date.setDate(date.getDate() - 6);
      start = toInputDate(date);
    } else if (nextPreset === "last30") {
      const date = new Date(now);
      date.setDate(date.getDate() - 29);
      start = toInputDate(date);
    } else if (nextPreset === "thisMonth") {
      const date = new Date(now.getFullYear(), now.getMonth(), 1);
      start = toInputDate(date);
    }
    setPreset(nextPreset);
    setStartDate(start);
    setEndDate(end);
    void loadReports(start, end);
  }

  const activeSection = useMemo(() => {
    if (!data) return null;
    if (tab === "incidents") return data.incidents;
    if (tab === "operations") return data.operations;
    if (tab === "technicians") return data.technicians;
    return data.regions;
  }, [data, tab]);

  async function exportSectionPdf() {
    if (!data || !activeSection) return;
    try {
      setExporting(true);
      await downloadBrandedPdf(`${tab}-report.pdf`, activeSection.title, sectionToPdfLines(activeSection), {
        reportSubtitle: `${activeSection.summary} · ${startDate} to ${endDate} · Generated ${formatGeneratedAt(data.generatedAt)}`,
      });
    } catch (exportError) {
      alert(exportError instanceof Error ? exportError.message : "Unable to export PDF.");
    } finally {
      setExporting(false);
    }
  }

  async function exportFullPdf() {
    if (!data) return;
    try {
      setExporting(true);
      const lines = [
        `Overall PowerGrid Report`,
        `Timeline: ${startDate} to ${endDate}`,
        `Generated: ${formatGeneratedAt(data.generatedAt)}`,
        "",
        ...sectionToPdfLines(data.incidents),
        "",
        ...sectionToPdfLines(data.operations),
        "",
        ...sectionToPdfLines(data.technicians),
        "",
        ...sectionToPdfLines(data.regions),
      ];
      await downloadBrandedPdf("overall-report.pdf", "Overall Administrator Report", lines, {
        reportSubtitle: `Incidents, operations, technicians, and regional/category analysis (${startDate} to ${endDate})`,
      });
    } catch (exportError) {
      alert(exportError instanceof Error ? exportError.message : "Unable to export full report.");
    } finally {
      setExporting(false);
    }
  }

  function exportSectionCsv() {
    if (!activeSection) return;

    if (tab === "technicians") {
      downloadCsv(
        "technicians-report.csv",
        ["Name", "Email", "Department", "Region", "Assigned", "Active", "Resolved", "Completion %"],
        (activeSection.records ?? []).map((row) => [
          String(row.name ?? ""),
          String(row.email ?? ""),
          String(row.department ?? ""),
          String(row.region ?? ""),
          String(row.assignedIncidents ?? ""),
          String(row.activeIncidents ?? ""),
          String(row.resolvedIncidents ?? ""),
          String(row.completionRate ?? ""),
        ]),
      );
      return;
    }

    if (tab === "operations") {
      downloadCsv(
        "operations-report.csv",
        ["Incident", "Team", "Status", "Priority", "District"],
        (activeSection.dispatchRecords ?? []).map((row) => [
          String(row.incident ?? ""),
          String(row.team ?? ""),
          String(row.status ?? ""),
          String(row.priority ?? ""),
          String(row.district ?? ""),
        ]),
      );
      return;
    }

    if (tab === "regions") {
      downloadCsv(
        "regions-categories-report.csv",
        ["District", "Category", "Count"],
        (activeSection.districtCategoryMatrix ?? []).map((row) => [row.district, row.category, String(row.count)]),
      );
      return;
    }

    downloadCsv(
      "incidents-report.csv",
      ["ID", "Type", "Status", "Priority", "District", "Assigned To", "Affected Customers", "Reported At", "Reporter"],
      (activeSection.records ?? []).map((row) => [
        String(row.id ?? ""),
        String(row.type ?? ""),
        String(row.status ?? ""),
        String(row.priority ?? ""),
        String(row.district ?? ""),
        String(row.assignedTo ?? ""),
        String(row.affectedCustomers ?? ""),
        String(row.reportedAt ?? ""),
        String(row.reporter ?? ""),
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overall Reports"
        subtitle="Generate administrator reports by incidents, operations, technicians, or region and category."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void exportSectionPdf()}
              disabled={exporting || !activeSection}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              {exporting ? "Exporting..." : "Export Tab (PDF)"}
            </button>
            <button
              type="button"
              onClick={exportSectionCsv}
              disabled={!activeSection}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              Export Tab (CSV)
            </button>
            <button
              type="button"
              onClick={() => void exportFullPdf()}
              disabled={exporting || !data}
              className={btnPrimary}
            >
              Export Full Report (PDF)
            </button>
          </div>
        }
      />

      <SurfaceCard title="Timeline Filter" subtitle="Generate reports for a specific date range.">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm text-gray-700">
            <span className="text-xs font-medium text-gray-500">Start date</span>
            <input
              type="date"
              value={startDate}
              onChange={(event) => {
                setPreset("custom");
                setStartDate(event.target.value);
              }}
              className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-700">
            <span className="text-xs font-medium text-gray-500">End date</span>
            <input
              type="date"
              value={endDate}
              onChange={(event) => {
                setPreset("custom");
                setEndDate(event.target.value);
              }}
              className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => void loadReports(startDate, endDate)}
            disabled={loading || !startDate || !endDate}
            className={btnPrimaryCompact}
          >
            {loading ? "Loading..." : "Apply timeline"}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => applyPreset("last7")}
            className={presetButtonClass(preset === "last7")}
          >
            Last 7 days
          </button>
          <button
            type="button"
            onClick={() => applyPreset("last30")}
            className={presetButtonClass(preset === "last30")}
          >
            Last 30 days
          </button>
          <button
            type="button"
            onClick={() => applyPreset("thisMonth")}
            className={presetButtonClass(preset === "thisMonth")}
          >
            This month
          </button>
          <span
            className={presetCustomBadgeClass(preset === "custom")}
          >
            Custom
          </span>
        </div>
      </SurfaceCard>

      {data ? (
        <p className="text-xs text-gray-500">
          Last generated: {formatGeneratedAt(data.generatedAt)}
          {data.dateRange ? ` · Timeline: ${data.dateRange.startDate} to ${data.dateRange.endDate}` : ""}
        </p>
      ) : null}
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      {loading ? <p className="text-sm text-gray-600">Loading report data...</p> : null}

      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={tabButtonClass(tab === item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {activeSection ? (
        <>
          <p className="text-sm text-gray-600">{activeSection.summary}</p>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {activeSection.kpis.map((item) => (
              <StatCard key={item.title} item={item} />
            ))}
          </div>

          {tab === "incidents" ? (
            <>
              <div className="grid gap-6 xl:grid-cols-2">
                <BreakdownChart title="Incidents by Status" data={activeSection.byStatus ?? []} />
                <BreakdownChart title="Incidents by Priority" data={activeSection.byPriority ?? []} />
              </div>
              <div className="grid gap-6 xl:grid-cols-2">
                <BreakdownChart title="Incidents by Category" data={activeSection.byCategory ?? []} />
                <BreakdownChart title="Incidents by District" data={activeSection.byDistrict ?? []} />
              </div>
              <RecordsTable
                title="Recent Incidents"
                columns={[
                  { key: "id", label: "ID" },
                  { key: "type", label: "Type" },
                  { key: "status", label: "Status" },
                  { key: "priority", label: "Priority" },
                  { key: "district", label: "District" },
                  { key: "assignedTo", label: "Assigned" },
                ]}
                rows={activeSection.records ?? []}
              />
            </>
          ) : null}

          {tab === "operations" ? (
            <>
              <div className="grid gap-6 xl:grid-cols-2">
                <BreakdownChart title="Operations Pipeline by Status" data={activeSection.byStatus ?? []} />
                <BreakdownChart title="Team Workload" data={activeSection.teamWorkload ?? []} />
              </div>
              <RecordsTable
                title="Dispatch & Assignment Records"
                columns={[
                  { key: "incident", label: "Incident" },
                  { key: "team", label: "Team" },
                  { key: "status", label: "Status" },
                  { key: "priority", label: "Priority" },
                  { key: "district", label: "District" },
                ]}
                rows={activeSection.dispatchRecords ?? []}
              />
            </>
          ) : null}

          {tab === "technicians" ? (
            <RecordsTable
              title="Technician Performance"
              columns={[
                { key: "name", label: "Technician" },
                { key: "department", label: "Department" },
                { key: "region", label: "Region" },
                { key: "assignedIncidents", label: "Assigned" },
                { key: "activeIncidents", label: "Active" },
                { key: "resolvedIncidents", label: "Resolved" },
                { key: "completionRate", label: "Completion %" },
              ]}
              rows={activeSection.records ?? []}
            />
          ) : null}

          {tab === "regions" ? (
            <>
              <div className="grid gap-6 xl:grid-cols-2">
                <BreakdownChart title="Incidents by District" data={activeSection.byDistrict ?? []} />
                <BreakdownChart title="Incidents by Region" data={activeSection.byRegion ?? []} />
              </div>
              <BreakdownChart title="Incidents by Category" data={activeSection.byCategory ?? []} />
              <RecordsTable
                title="District & Category Matrix"
                columns={[
                  { key: "district", label: "District" },
                  { key: "category", label: "Category" },
                  { key: "count", label: "Count" },
                ]}
                rows={activeSection.districtCategoryMatrix ?? []}
              />
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
