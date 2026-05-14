import { useState } from "react";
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
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";

const queue = [
  {
    id: "INC-2024-0032",
    text: "Complete power loss in Kimironko, traffic lights and homes affected.",
    predictedType: "Power Outage",
    confidence: 0.93,
    priority: "High",
    probableCause: "Equipment Failure",
    affectedEstimate: 245,
  },
  {
    id: "INC-2024-0031",
    text: "Unstable voltage observed on multiple feeder lines in Remera.",
    predictedType: "Voltage Fluctuation",
    confidence: 0.87,
    priority: "Medium",
    probableCause: "Operational",
    affectedEstimate: 78,
  },
  {
    id: "INC-2024-0030",
    text: "Transformer noise and outage in Musanze downtown.",
    predictedType: "Transformer Issue",
    confidence: 0.95,
    priority: "Critical",
    probableCause: "Equipment Failure",
    affectedEstimate: 532,
  },
];

const distribution = [
  { name: "Power Outage", value: 45, color: "#2563eb" },
  { name: "Voltage Fluctuation", value: 25, color: "#f59e0b" },
  { name: "Line Fault", value: 15, color: "#ef4444" },
  { name: "Transformer", value: 10, color: "#8b5cf6" },
  { name: "Meter Issue", value: 5, color: "#3b82f6" },
];

const modelPerformance = [
  { week: "W1", precision: 81, recall: 78 },
  { week: "W2", precision: 84, recall: 80 },
  { week: "W3", precision: 86, recall: 82 },
  { week: "W4", precision: 89, recall: 85 },
];

export function AIClassificationPage() {
  const [selectedIncident, setSelectedIncident] = useState(queue[0].id);
  const [overrideType, setOverrideType] = useState("");
  const active = queue.find((item) => item.id === selectedIncident) ?? queue[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Incident Classification"
        subtitle="Automated categorization, confidence scoring, and manual override workflow."
      />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <SurfaceCard title="Classification Queue" subtitle="Review model outputs before dispatch and triage decisions.">
          <div className="space-y-3">
            {queue.map((incident) => (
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
                <p className="mt-1 text-sm text-gray-700">{incident.predictedType}</p>
                <p className="mt-1 text-xs text-gray-600 line-clamp-2">{incident.text}</p>
              </button>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Classification Result">
          <div className="space-y-4">
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">Incident</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">{active.id}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">Predicted Type</p>
              <p className="mt-1 text-sm text-gray-900">{active.predictedType}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">Priority</p>
              <p className="mt-1 text-sm text-gray-900">{active.priority}</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-gray-500">Probable Cause</p>
              <p className="mt-1 text-sm text-gray-900">{active.probableCause}</p>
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
              <button className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
                Save Classification Decision
              </button>
            </div>
          </div>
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
