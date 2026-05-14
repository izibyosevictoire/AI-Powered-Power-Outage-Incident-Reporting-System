import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Badge } from "../components/ui/badge";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { Download, TrendingDown, TrendingUp, AlertTriangle, Zap, Cloud, Wrench } from "lucide-react";

const incidentVolumeData = [
  { name: "Mon", incidents: 12, resolved: 10 },
  { name: "Tue", incidents: 19, resolved: 15 },
  { name: "Wed", incidents: 15, resolved: 18 },
  { name: "Thu", incidents: 22, resolved: 20 },
  { name: "Fri", incidents: 18, resolved: 16 },
  { name: "Sat", incidents: 8, resolved: 9 },
  { name: "Sun", incidents: 6, resolved: 7 },
];

const incidentTypeData = [
  { name: "Power Outage", value: 45, color: "#3b82f6" },
  { name: "Voltage Fluctuation", value: 25, color: "#f59e0b" },
  { name: "Line Fault", value: 15, color: "#ef4444" },
  { name: "Transformer Issue", value: 10, color: "#8b5cf6" },
  { name: "Meter Issue", value: 5, color: "#10b981" },
];

const responseTimeData = [
  { name: "Week 1", avgTime: 25 },
  { name: "Week 2", avgTime: 22 },
  { name: "Week 3", avgTime: 20 },
  { name: "Week 4", avgTime: 18 },
];

const districtData = [
  { name: "Gasabo", incidents: 45 },
  { name: "Kicukiro", incidents: 32 },
  { name: "Nyarugenge", incidents: 28 },
  { name: "Musanze", incidents: 20 },
  { name: "Huye", incidents: 15 },
  { name: "Rubavu", incidents: 12 },
];

const rootCauseData = [
  { name: "Equipment Failure", value: 35 },
  { name: "Weather", value: 30 },
  { name: "Third-Party", value: 20 },
  { name: "Operational", value: 10 },
  { name: "Unknown", value: 5 },
];

// Predictive Analytics Data
const forecastData = [
  { name: "Week 1", historical: 85, predicted: null, confidence: null },
  { name: "Week 2", historical: 92, predicted: null, confidence: null },
  { name: "Week 3", historical: 78, predicted: null, confidence: null },
  { name: "Week 4", historical: 88, predicted: null, confidence: null },
  { name: "Week 5", historical: null, predicted: 82, confidence: 85 },
  { name: "Week 6", historical: null, predicted: 95, confidence: 82 },
  { name: "Week 7", historical: null, predicted: 88, confidence: 78 },
  { name: "Week 8", historical: null, predicted: 91, confidence: 75 },
];

const riskAreas = [
  { area: "Gasabo - Kimironko", risk: "High", probability: 85, reason: "Aging infrastructure + Weather forecast", icon: Wrench },
  { area: "Kicukiro - Gikondo", risk: "Medium", probability: 62, reason: "Increased load demand", icon: Zap },
  { area: "Nyarugenge - City Center", risk: "Low", probability: 28, reason: "Recent maintenance completed", icon: AlertTriangle },
  { area: "Musanze - Downtown", risk: "High", probability: 78, reason: "Severe weather predicted", icon: Cloud },
];

const equipmentRisk = [
  { equipment: "Transformer T-1045", location: "Kimironko", risk: 92, nextMaintenance: "Overdue", status: "critical" },
  { equipment: "Distribution Line DL-234", location: "Remera", risk: 78, nextMaintenance: "2 weeks", status: "warning" },
  { equipment: "Transformer T-892", location: "Gikondo", risk: 65, nextMaintenance: "1 month", status: "warning" },
  { equipment: "Substation S-12", location: "City Center", risk: 42, nextMaintenance: "3 months", status: "normal" },
];

export default function Analytics() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics & Reports</h1>
          <p className="text-gray-600">Comprehensive incident analytics and performance metrics</p>
        </div>
        <div className="flex gap-2">
          <Select defaultValue="7days">
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 Days</SelectItem>
              <SelectItem value="30days">Last 30 Days</SelectItem>
              <SelectItem value="90days">Last 90 Days</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Incidents</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">145</p>
                <div className="flex items-center gap-1 mt-2 text-green-600">
                  <TrendingDown className="w-4 h-4" />
                  <span className="text-sm">12% vs last period</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg Response Time</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">18 min</p>
                <div className="flex items-center gap-1 mt-2 text-green-600">
                  <TrendingDown className="w-4 h-4" />
                  <span className="text-sm">-5 min improvement</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Resolution Rate</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">94%</p>
                <div className="flex items-center gap-1 mt-2 text-green-600">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm">+3% improvement</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">SLA Compliance</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">87%</p>
                <div className="flex items-center gap-1 mt-2 text-red-600">
                  <TrendingDown className="w-4 h-4" />
                  <span className="text-sm">-2% vs target</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="geographic">Geographic</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Incident Volume */}
            <Card>
              <CardHeader>
                <CardTitle>Incident Volume</CardTitle>
                <CardDescription>Daily incident reports and resolutions</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={incidentVolumeData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="incidents" fill="#3b82f6" name="Reported" />
                    <Bar dataKey="resolved" fill="#10b981" name="Resolved" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Incident Types */}
            <Card>
              <CardHeader>
                <CardTitle>Incident Types Distribution</CardTitle>
                <CardDescription>Breakdown by incident category</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={incidentTypeData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {incidentTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Response Time Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Response Time Trend</CardTitle>
                <CardDescription>Average response time over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={responseTimeData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="avgTime" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} name="Avg Time (min)" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Root Cause Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Root Cause Analysis</CardTitle>
                <CardDescription>Distribution of incident causes</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={rootCauseData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#8b5cf6" name="Incidents" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="geographic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Incidents by District</CardTitle>
              <CardDescription>Geographic distribution of incidents</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={districtData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="incidents" fill="#f59e0b" name="Incidents" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Team Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {["Team Alpha", "Team Beta", "Team Gamma", "Team Delta"].map((team, idx) => (
                    <div key={team}>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">{team}</span>
                        <span className="text-sm text-gray-600">{95 - idx * 3}%</span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500"
                          style={{ width: `${95 - idx * 3}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>SLA Compliance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { label: "Response Time", value: 92 },
                    { label: "Resolution Time", value: 85 },
                    { label: "Customer Communication", value: 94 },
                    { label: "Follow-up", value: 88 },
                  ].map((metric) => (
                    <div key={metric.label}>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">{metric.label}</span>
                        <span className="text-sm text-gray-600">{metric.value}%</span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${metric.value >= 90 ? "bg-green-500" : "bg-yellow-500"}`}
                          style={{ width: `${metric.value}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Customer Satisfaction</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="text-6xl font-bold text-gray-900 mb-2">4.3</div>
                  <div className="text-yellow-500 text-2xl mb-4">★★★★☆</div>
                  <p className="text-sm text-gray-600">Based on 243 responses</p>
                  <div className="mt-6 space-y-2">
                    {[5, 4, 3, 2, 1].map((stars) => (
                      <div key={stars} className="flex items-center gap-2">
                        <span className="text-sm text-gray-600 w-3">{stars}</span>
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-yellow-500"
                            style={{ width: `${(6 - stars) * 20}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Predictive Analytics */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Predictive Analytics</h1>
            <p className="text-gray-600">Forecasting and risk assessment</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Incident Forecast</CardTitle>
              <CardDescription>Historical vs Predicted Incidents</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={forecastData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="historical" stroke="#3b82f6" name="Historical" />
                  <Line type="monotone" dataKey="predicted" stroke="#f59e0b" name="Predicted" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Risk Areas</CardTitle>
              <CardDescription>High-risk areas based on probability</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {riskAreas.map((area) => (
                  <div key={area.area} className="flex items-center gap-2">
                    <area.icon className="w-4 h-4" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-700">{area.area}</p>
                      <p className="text-sm text-gray-600">
                        {area.risk} Risk ({area.probability}%)
                      </p>
                      <p className="text-xs text-gray-500">{area.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Equipment Risk</CardTitle>
              <CardDescription>Equipment risk levels and maintenance status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {equipmentRisk.map((equipment) => (
                  <div key={equipment.equipment} className="flex items-center gap-2">
                    <Badge
                      className={`${
                        equipment.status === "critical"
                          ? "bg-red-500"
                          : equipment.status === "warning"
                          ? "bg-yellow-500"
                          : "bg-green-500"
                      }`}
                    >
                      {equipment.status.toUpperCase()}
                    </Badge>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-700">{equipment.equipment}</p>
                      <p className="text-sm text-gray-600">
                        Location: {equipment.location}, Risk: {equipment.risk}%
                      </p>
                      <p className="text-xs text-gray-500">Next Maintenance: {equipment.nextMaintenance}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}