import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { MapPin, Layers, ZoomIn, ZoomOut, Maximize } from "lucide-react";

const outages = [
  { id: 1, lat: -1.9441, lng: 30.0619, severity: "high", customers: 245, area: "Kimironko" },
  { id: 2, lat: -1.9536, lng: 30.0870, severity: "medium", customers: 78, area: "Remera" },
  { id: 3, lat: -1.4687, lng: 29.6003, severity: "critical", customers: 532, area: "Musanze" },
  { id: 4, lat: -2.5968, lng: 29.7422, severity: "medium", customers: 120, area: "Huye" },
  { id: 5, lat: -1.6930, lng: 29.2678, severity: "high", customers: 310, area: "Rubavu" },
];

export default function OutageMap() {
  const [mapLayer, setMapLayer] = useState("outages");
  const [selectedOutage, setSelectedOutage] = useState<number | null>(null);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-500";
      case "high":
        return "bg-orange-500";
      case "medium":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Outage Map</h1>
          <p className="text-gray-600">Real-time geographic visualization of power outages</p>
        </div>
        <div className="flex gap-2">
          <Select value={mapLayer} onValueChange={setMapLayer}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="outages">All Outages</SelectItem>
              <SelectItem value="critical">Critical Only</SelectItem>
              <SelectItem value="crews">Crew Locations</SelectItem>
              <SelectItem value="density">Heat Map</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Active Outages</p>
            <p className="text-2xl font-bold text-gray-900">{outages.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Critical</p>
            <p className="text-2xl font-bold text-red-600">
              {outages.filter((o) => o.severity === "critical").length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Total Affected</p>
            <p className="text-2xl font-bold text-gray-900">
              {outages.reduce((sum, o) => sum + o.customers, 0)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Areas</p>
            <p className="text-2xl font-bold text-gray-900">5</p>
          </CardContent>
        </Card>
      </div>

      {/* Map Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map */}
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <div className="relative h-[600px] bg-gray-100 rounded-lg overflow-hidden">
              {/* Mock Map Background */}
              <div className="absolute inset-0 bg-gradient-to-br from-[#EAF3FC] to-green-50">
                {/* Grid lines for map effect */}
                <div className="absolute inset-0" style={{
                  backgroundImage: 'linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)',
                  backgroundSize: '40px 40px'
                }}></div>

                {/* Outage markers */}
                {outages.map((outage) => (
                  <div
                    key={outage.id}
                    className="absolute transform -translate-x-1/2 -translate-y-full cursor-pointer"
                    style={{
                      left: `${20 + outage.id * 15}%`,
                      top: `${30 + outage.id * 10}%`,
                    }}
                    onClick={() => setSelectedOutage(outage.id)}
                  >
                    <div className={`w-8 h-8 ${getSeverityColor(outage.severity)} rounded-full flex items-center justify-center shadow-lg animate-pulse`}>
                      <MapPin className="w-5 h-5 text-white" />
                    </div>
                    {selectedOutage === outage.id && (
                      <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 bg-white rounded-lg shadow-xl p-4 w-64 z-10">
                        <h3 className="font-semibold text-gray-900 mb-2">{outage.area}</h3>
                        <div className="space-y-1 text-sm">
                          <p className="text-gray-600">Severity: <Badge className={`${getSeverityColor(outage.severity)} text-white`}>{outage.severity}</Badge></p>
                          <p className="text-gray-600">Affected: {outage.customers} customers</p>
                        </div>
                        <Button size="sm" className="w-full mt-3">View Details</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Map Controls */}
              <div className="absolute top-4 right-4 flex flex-col gap-2">
                <Button size="sm" variant="secondary" className="shadow-lg">
                  <ZoomIn className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="secondary" className="shadow-lg">
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="secondary" className="shadow-lg">
                  <Layers className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="secondary" className="shadow-lg">
                  <Maximize className="w-4 h-4" />
                </Button>
              </div>

              {/* Legend */}
              <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3 text-sm">Severity Levels</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                    <span className="text-sm text-gray-700">Critical (532+ customers)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                    <span className="text-sm text-gray-700">High (200+ customers)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                    <span className="text-sm text-gray-700">Medium (&lt;200 customers)</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Outage List */}
        <Card>
          <CardHeader>
            <CardTitle>Active Outages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {outages.map((outage) => (
                <div
                  key={outage.id}
                  className={`p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                    selectedOutage === outage.id
                      ? "border-[#EAF3FC]0 bg-[#EAF3FC]"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setSelectedOutage(outage.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-3 h-3 ${getSeverityColor(outage.severity)} rounded-full mt-1 flex-shrink-0`}></div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{outage.area}</p>
                      <p className="text-sm text-gray-600 mt-1">
                        {outage.customers} customers affected
                      </p>
                      <Badge
                        className={`${getSeverityColor(outage.severity)} text-white mt-2`}
                        variant="secondary"
                      >
                        {outage.severity}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
