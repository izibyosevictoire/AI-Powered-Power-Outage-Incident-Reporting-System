import { useState } from "react";
import { Link } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Search, Filter, MapPin, Clock, ChevronRight } from "lucide-react";
import { useAuth } from "../lib/auth-context";

const allIncidents = [
  {
    id: "INC-2024-0032",
    type: "Power Outage",
    location: "Kigali, Kimironko",
    district: "Gasabo",
    priority: "High",
    status: "In Progress",
    reportedTime: "2024-03-03 14:30",
    assignedTo: "Team Alpha",
    affectedCustomers: 245,
    reportedBy: "John Customer",
    reporterEmail: "customer@demo.com",
  },
  {
    id: "INC-2024-0031",
    type: "Voltage Fluctuation",
    location: "Kigali, Remera",
    district: "Gasabo",
    priority: "Medium",
    status: "Assigned",
    reportedTime: "2024-03-03 13:15",
    assignedTo: "Sarah Staff",
    affectedCustomers: 78,
    reportedBy: "Alice Brown",
    reporterEmail: "alice@example.com",
  },
  {
    id: "INC-2024-0030",
    type: "Transformer Issue",
    location: "Musanze, Downtown",
    district: "Musanze",
    priority: "Critical",
    status: "In Progress",
    reportedTime: "2024-03-03 12:45",
    assignedTo: "Team Gamma",
    affectedCustomers: 532,
    reportedBy: "Bob Smith",
    reporterEmail: "bob@example.com",
  },
  {
    id: "INC-2024-0029",
    type: "Line Fault",
    location: "Huye, University Area",
    district: "Huye",
    priority: "Medium",
    status: "Resolved",
    reportedTime: "2024-03-03 11:20",
    assignedTo: "Team Delta",
    affectedCustomers: 120,
    reportedBy: "Carol White",
    reporterEmail: "carol@example.com",
  },
  {
    id: "INC-2024-0028",
    type: "Power Outage",
    location: "Kigali, Kimironko",
    district: "Gasabo",
    priority: "Low",
    status: "Reported",
    reportedTime: "2024-03-02 10:00",
    assignedTo: "Unassigned",
    affectedCustomers: 1,
    reportedBy: "John Customer",
    reporterEmail: "customer@demo.com",
  },
  {
    id: "INC-2024-0027",
    type: "Meter Issue",
    location: "Kigali, Nyarutarama",
    district: "Gasabo",
    priority: "Low",
    status: "Reported",
    reportedTime: "2024-03-03 09:30",
    assignedTo: "Unassigned",
    affectedCustomers: 1,
    reportedBy: "David Green",
    reporterEmail: "david@example.com",
  },
  {
    id: "INC-2024-0026",
    type: "Voltage Fluctuation",
    location: "Kigali, Kimironko",
    district: "Gasabo",
    priority: "Medium",
    status: "Pending",
    reportedTime: "2024-03-01 16:00",
    assignedTo: "Unassigned",
    affectedCustomers: 1,
    reportedBy: "John Customer",
    reporterEmail: "customer@demo.com",
  },
];

export default function IncidentList() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  if (!user) return null;

  // Filter incidents based on user role
  const getIncidentsForUser = () => {
    if (user.role === "customer") {
      // Customers see only their own reports
      return allIncidents.filter(inc => inc.reporterEmail === user.email);
    } else if (user.role === "staff") {
      // Staff see incidents assigned to them or unassigned
      return allIncidents.filter(inc => 
        inc.assignedTo === user.name || 
        inc.assignedTo.includes(user.name) ||
        inc.assignedTo === "Unassigned" ||
        inc.status === "Reported"
      );
    } else {
      // Supervisors, Managers, and Administrators see all incidents
      return allIncidents;
    }
  };

  const incidents = getIncidentsForUser();

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Critical":
        return "bg-red-100 text-red-800";
      case "High":
        return "bg-orange-100 text-orange-800";
      case "Medium":
        return "bg-yellow-100 text-yellow-800";
      case "Low":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Resolved":
        return "bg-green-100 text-green-800";
      case "In Progress":
        return "bg-[#EAF3FC] text-gray-900";
      case "Assigned":
        return "bg-purple-100 text-purple-800";
      case "Verified":
        return "bg-cyan-100 text-cyan-800";
      case "Reported":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const filteredIncidents = incidents.filter((incident) => {
    const matchesSearch =
      incident.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || incident.status === statusFilter;
    const matchesPriority = priorityFilter === "all" || incident.priority === priorityFilter;
    const matchesType = typeFilter === "all" || incident.type === typeFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {user.role === "customer" 
              ? "My Reports" 
              : user.role === "staff"
              ? "My Assigned Tasks"
              : "Incident Management"}
          </h1>
          <p className="text-gray-600">
            {user.role === "customer"
              ? "View and track your reported incidents"
              : user.role === "staff"
              ? "View incidents assigned to you"
              : "Monitor and manage all reported incidents"}
          </p>
        </div>
        <Link to="/report">
          <Button>Report New Incident</Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search incidents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Reported">Reported</SelectItem>
                  <SelectItem value="Verified">Verified</SelectItem>
                  <SelectItem value="Assigned">Assigned</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Priority</label>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Type</label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="Power Outage">Power Outage</SelectItem>
                  <SelectItem value="Voltage Fluctuation">Voltage Fluctuation</SelectItem>
                  <SelectItem value="Line Fault">Line Fault</SelectItem>
                  <SelectItem value="Transformer Issue">Transformer Issue</SelectItem>
                  <SelectItem value="Meter Issue">Meter Issue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Total Incidents</p>
            <p className="text-2xl font-bold text-gray-900">{filteredIncidents.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Active</p>
            <p className="text-2xl font-bold text-[#005BAA]">
              {filteredIncidents.filter((i) => i.status === "In Progress").length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Resolved</p>
            <p className="text-2xl font-bold text-green-600">
              {filteredIncidents.filter((i) => i.status === "Resolved").length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-gray-600">Critical</p>
            <p className="text-2xl font-bold text-red-600">
              {filteredIncidents.filter((i) => i.priority === "Critical").length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Incidents List */}
      <Card>
        <CardHeader>
          <CardTitle>All Incidents ({filteredIncidents.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredIncidents.map((incident) => (
              <Link key={incident.id} to={`/incidents/${incident.id}`}>
                <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span className="font-semibold text-gray-900">{incident.id}</span>
                        <Badge className={getPriorityColor(incident.priority)} variant="secondary">
                          {incident.priority}
                        </Badge>
                        <Badge className={getStatusColor(incident.status)} variant="secondary">
                          {incident.status}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-gray-900 mb-1">{incident.type}</p>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {incident.location}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {incident.reportedTime}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm">
                        <span className="text-gray-600">
                          Assigned to: <span className="font-medium">{incident.assignedTo}</span>
                        </span>
                        <span className="text-gray-600">
                          Affected: <span className="font-medium">{incident.affectedCustomers} customers</span>
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}