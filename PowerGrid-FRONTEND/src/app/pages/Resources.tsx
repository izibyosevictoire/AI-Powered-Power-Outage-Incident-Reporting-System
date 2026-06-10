import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Users, Truck, MapPin, Clock, Phone, User } from "lucide-react";

const teams = [
  {
    name: "Team Alpha",
    lead: "John Kalisa",
    members: 4,
    status: "On Site",
    location: "Kimironko",
    currentIncident: "INC-2024-0032",
    availability: "busy",
  },
  {
    name: "Team Beta",
    lead: "Mary Uwase",
    members: 3,
    status: "En Route",
    location: "Remera",
    currentIncident: "INC-2024-0031",
    availability: "busy",
  },
  {
    name: "Team Gamma",
    lead: "Peter Nkusi",
    members: 4,
    status: "On Site",
    location: "Musanze",
    currentIncident: "INC-2024-0030",
    availability: "busy",
  },
  {
    name: "Team Delta",
    lead: "Sarah Mukamana",
    members: 3,
    status: "Available",
    location: "Kigali Base",
    currentIncident: "-",
    availability: "available",
  },
  {
    name: "Team Epsilon",
    lead: "James Habimana",
    members: 4,
    status: "Available",
    location: "Kigali Base",
    currentIncident: "-",
    availability: "available",
  },
];

const equipment = [
  { name: "Utility Truck 001", status: "In Use", team: "Team Alpha", location: "Kimironko" },
  { name: "Utility Truck 002", status: "In Use", team: "Team Beta", location: "Remera" },
  { name: "Utility Truck 003", status: "In Use", team: "Team Gamma", location: "Musanze" },
  { name: "Utility Truck 004", status: "Available", team: "-", location: "Kigali Base" },
  { name: "Utility Truck 005", status: "Maintenance", team: "-", location: "Workshop" },
  { name: "Crane Vehicle 001", status: "Available", team: "-", location: "Kigali Base" },
  { name: "Testing Equipment Set A", status: "In Use", team: "Team Alpha", location: "Kimironko" },
  { name: "Testing Equipment Set B", status: "Available", team: "-", location: "Kigali Base" },
];

export default function Resources() {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "Available":
        return "bg-green-100 text-green-800";
      case "On Site":
      case "En Route":
      case "In Use":
        return "bg-[#EAF3FC] text-gray-900";
      case "Maintenance":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getAvailabilityColor = (availability: string) => {
    return availability === "available" ? "bg-green-500" : "bg-orange-500";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Resource Management</h1>
          <p className="text-gray-600">Manage teams, vehicles, and equipment</p>
        </div>
        <div className="flex gap-2">
          <Button>Dispatch Team</Button>
          <Button variant="outline">View Schedule</Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-[#005BAA]" />
              <div>
                <p className="text-sm text-gray-600">Total Teams</p>
                <p className="text-2xl font-bold text-gray-900">{teams.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">Available</p>
                <p className="text-2xl font-bold text-gray-900">
                  {teams.filter((t) => t.availability === "available").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Truck className="w-8 h-8 text-purple-600" />
              <div>
                <p className="text-sm text-gray-600">Vehicles</p>
                <p className="text-2xl font-bold text-gray-900">
                  {equipment.filter((e) => e.name.includes("Truck") || e.name.includes("Crane")).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Clock className="w-8 h-8 text-orange-600" />
              <div>
                <p className="text-sm text-gray-600">Active</p>
                <p className="text-2xl font-bold text-gray-900">
                  {teams.filter((t) => t.availability === "busy").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Teams */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Field Teams</CardTitle>
            <Select defaultValue="all">
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Teams</SelectItem>
                <SelectItem value="available">Available Only</SelectItem>
                <SelectItem value="busy">Busy Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map((team) => (
              <div key={team.name} className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 ${getAvailabilityColor(team.availability)} rounded-full`}></div>
                    <h3 className="font-semibold text-gray-900">{team.name}</h3>
                  </div>
                  <Badge className={getStatusColor(team.status)} variant="secondary">
                    {team.status}
                  </Badge>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <User className="w-4 h-4" />
                    <span>Lead: {team.lead}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Users className="w-4 h-4" />
                    <span>{team.members} members</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span>{team.location}</span>
                  </div>
                  {team.currentIncident !== "-" && (
                    <div className="pt-2 mt-2 border-t">
                      <p className="text-xs text-gray-500">Current Assignment:</p>
                      <p className="font-medium text-gray-900">{team.currentIncident}</p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" className="flex-1">
                    <Phone className="w-4 h-4 mr-1" />
                    Contact
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1">
                    <MapPin className="w-4 h-4 mr-1" />
                    Track
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Equipment */}
      <Card>
        <CardHeader>
          <CardTitle>Equipment & Vehicles</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {equipment.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-4">
                  <Truck className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-900">{item.name}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                      <span>{item.team}</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {item.location}
                      </span>
                    </div>
                  </div>
                </div>
                <Badge className={getStatusColor(item.status)} variant="secondary">
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}