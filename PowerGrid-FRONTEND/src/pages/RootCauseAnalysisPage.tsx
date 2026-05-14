import { useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";

const incidents = [
  { id: "INC-2024-0032", type: "Power Outage", location: "Kimironko", status: "In Progress" },
  { id: "INC-2024-0031", type: "Voltage Fluctuation", location: "Remera", status: "Assigned" },
  { id: "INC-2024-0030", type: "Transformer Issue", location: "Musanze", status: "In Progress" },
];

const trends = [
  { cause: "Equipment Failure", count: 35 },
  { cause: "Weather Related", count: 30 },
  { cause: "Third-Party Damage", count: 20 },
  { cause: "Operational Error", count: 10 },
  { cause: "Overload", count: 5 },
];

export function RootCauseAnalysisPage() {
  const [selectedIncident, setSelectedIncident] = useState(incidents[0]?.id ?? "");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Root Cause Analysis"
        subtitle="Document investigation outcomes, evidence, corrective actions, and preventive recommendations."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_2fr]">
        <SurfaceCard title="Incident Selection">
          <div className="space-y-2">
            {incidents.map((incident) => (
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
          </div>
        </SurfaceCard>

        <SurfaceCard title="Investigation Form">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">Root Cause Category</label>
              <select className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm">
                <option>Equipment Failure</option>
                <option>Weather Related</option>
                <option>Third-Party Damage</option>
                <option>Operational Error</option>
                <option>Overload</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">Investigation Summary</label>
              <textarea
                className="min-h-24 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="Document findings and validation process..."
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">Contributing Factors</label>
              <textarea
                className="min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="List contributing environmental, technical, and operational factors..."
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Corrective Action</label>
              <textarea className="min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Preventive Recommendation</label>
              <textarea className="min-h-20 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700">
              Attach Evidence
            </button>
            <button className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
              Save RCA Record
            </button>
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="Root Cause Trend Snapshot">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {trends.map((item) => (
            <div key={item.cause} className="rounded-lg border border-gray-200 p-4">
              <p className="text-sm font-medium text-gray-900">{item.cause}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{item.count}</p>
              <p className="text-xs text-gray-500">Incidents this period</p>
            </div>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
