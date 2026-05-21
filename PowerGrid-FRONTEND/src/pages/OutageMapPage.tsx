import { useEffect, useState } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { getOutagePointsApi } from "../lib/operationsApi";

function severityColor(severity: string) {
  if (severity === "critical") return "#ef4444";
  if (severity === "high") return "#f97316";
  return "#f59e0b";
}

export function OutageMapPage() {
  const [outages, setOutages] = useState<{ id: string; area: string; fullLocation?: string; district?: string; severity: string; customers: number; position: [number, number] }[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const rows = await getOutagePointsApi();
        if (!mounted) return;
        setOutages(rows);
        if (rows[0]) setSelected(rows[0].id);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load outage map data.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const selectedOutage = outages.find((item) => item.id === selected) ?? outages[0];
  if (!selectedOutage) return <p className="text-sm text-gray-600">No outages found yet.</p>;

  return (
    <div className="space-y-6">
      <PageHeader title="Outage Map" subtitle="Real-time geographic visualization of active outages." />
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <SurfaceCard className="overflow-hidden p-0">
          <div className="h-[600px]">
            <MapContainer center={selectedOutage.position} zoom={9} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {outages.map((item) => (
                <CircleMarker
                  key={item.id}
                  center={item.position}
                  radius={selected === item.id ? 13 : 10}
                  pathOptions={{
                    color: "#ffffff",
                    weight: 2,
                    fillColor: severityColor(item.severity),
                    fillOpacity: 0.95,
                  }}
                  eventHandlers={{ click: () => setSelected(item.id) }}
                >
                  <Popup>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-gray-900">{item.area}</p>
                      {item.fullLocation ? <p className="text-xs text-gray-700">{item.fullLocation}</p> : null}
                      <p className="text-xs text-gray-600">Severity: {item.severity}</p>
                      <p className="text-xs text-gray-600">Affected customers: {item.customers}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard title="Active Outages">
          <div className="space-y-3">
            {outages.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  selected === item.id ? "border-blue-300 bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-gray-900">{item.area}</p>
                  <span
                    className="rounded-full px-2 py-1 text-xs font-medium text-white"
                    style={{ backgroundColor: severityColor(item.severity) }}
                  >
                    {item.severity}
                  </span>
                </div>
                {item.fullLocation ? <p className="mt-1 text-xs text-gray-500">{item.fullLocation}</p> : null}
                <p className="mt-1 text-sm text-gray-600">{item.customers} customers affected</p>
              </button>
            ))}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
