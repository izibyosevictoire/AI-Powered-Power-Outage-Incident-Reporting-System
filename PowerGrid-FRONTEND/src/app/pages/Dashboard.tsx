import { Link } from "react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  TrendingUp,
  MapPin,
  FileText,
  Zap,
  Wrench,
  Users as UsersIcon,
} from "lucide-react";
import { useAuth } from "../lib/auth-context";
import { Alert, AlertDescription } from "../components/ui/alert";

// Role-specific stats configuration
const getStatsForRole = (role: string) => {
  const commonStats = [
    {
      title: "Active Outages",
      value: "12",
      change: "-3 from yesterday",
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Resolved Today",
      value: "28",
      change: "+15% from yesterday",
      icon: CheckCircle2,
      color: "text-green-600",
      bg: "bg-green-50",
    },
  ];

  const roleSpecificStats: Record<string, any[]> = {
    customer: [
      ...commonStats,
      {
        title: "My Reports",
        value: "3",
        change: "Active incidents",
        icon: FileText,
        color: "text-[#005BAA]",
        bg: "bg-[#EAF3FC]",
      },
      {
        title: "Avg Resolution",
        value: "2.5 hrs",
        change: "For my area",
        icon: Clock,
        color: "text-purple-600",
        bg: "bg-purple-50",
      },
    ],
    staff: [
      ...commonStats,
      {
        title: "Assigned to Me",
        value: "5",
        change: "Pending tasks",
        icon: Wrench,
        color: "text-[#005BAA]",
        bg: "bg-[#EAF3FC]",
      },
      {
        title: "Completed Today",
        value: "8",
        change: "+2 from yesterday",
        icon: CheckCircle2,
        color: "text-purple-600",
        bg: "bg-purple-50",
      },
    ],
    supervisor: [
      ...commonStats,
      {
        title: "Team Performance",
        value: "92%",
        change: "+5% this week",
        icon: TrendingUp,
        color: "text-[#005BAA]",
        bg: "bg-[#EAF3FC]",
      },
      {
        title: "Active Teams",
        value: "6",
        change: "In the field",
        icon: UsersIcon,
        color: "text-purple-600",
        bg: "bg-purple-50",
      },
    ],
    manager: [
      ...commonStats,
      {
        title: "Avg Response Time",
        value: "18 min",
        change: "-5 min from last week",
        icon: Clock,
        color: "text-[#005BAA]",
        bg: "bg-[#EAF3FC]",
      },
      {
        title: "Total Incidents",
        value: "145",
        change: "This month",
        icon: Activity,
        color: "text-purple-600",
        bg: "bg-purple-50",
      },
    ],
    administrator: [
      ...commonStats,
      {
        title: "System Health",
        value: "98%",
        change: "All systems operational",
        icon: Activity,
        color: "text-[#005BAA]",
        bg: "bg-[#EAF3FC]",
      },
      {
        title: "Total Users",
        value: "342",
        change: "+12 this month",
        icon: UsersIcon,
        color: "text-purple-600",
        bg: "bg-purple-50",
      },
    ],
  };

  return roleSpecificStats[role] || commonStats;
};

// Role-specific incidents
const getIncidentsForRole = (role: string) => {
  const allIncidents = [
    {
      id: "INC-2024-0032",
      type: "Power Outage",
      location: "Kigali, Kimironko",
      priority: "High",
      status: "In Progress",
      time: "15 min ago",
      assignedTo: "Team Alpha",
    },
    {
      id: "INC-2024-0031",
      type: "Voltage Fluctuation",
      location: "Kigali, Remera",
      priority: "Medium",
      status: "Assigned",
      time: "1 hour ago",
      assignedTo: "Sarah Staff",
    },
    {
      id: "INC-2024-0030",
      type: "Transformer Issue",
      location: "Musanze, Downtown",
      priority: "Critical",
      status: "In Progress",
      time: "2 hours ago",
      assignedTo: "Team Beta",
    },
    {
      id: "INC-2024-0029",
      type: "Line Fault",
      location: "Huye, University Area",
      priority: "Medium",
      status: "Resolved",
      time: "3 hours ago",
      assignedTo: "Team Gamma",
    },
  ];

  if (role === "customer") {
    return [
      {
        id: "INC-2024-0032",
        type: "Power Outage",
        location: "Kigali, Kimironko",
        priority: "High",
        status: "In Progress",
        time: "15 min ago",
        assignedTo: "Team Alpha",
      },
      {
        id: "INC-2024-0028",
        type: "Voltage Fluctuation",
        location: "Kigali, Kimironko",
        priority: "Low",
        status: "Pending",
        time: "1 day ago",
        assignedTo: "Unassigned",
      },
    ];
  }

  if (role === "staff") {
    return allIncidents.filter((inc) => 
      inc.assignedTo === "Sarah Staff" || inc.status === "Assigned"
    );
  }

  return allIncidents;
};

// Role-specific notifications
const getNotificationsForRole = (role: string) => {
  const commonNotifications = [
    {
      title: "High outage density detected",
      message: "Kimironko area showing 8 outage reports in the last hour",
      time: "10 min ago",
      type: "warning",
    },
  ];

  const roleSpecificNotifications: Record<string, any[]> = {
    customer: [
      {
        title: "Your incident is being addressed",
        message: "INC-2024-0032 has been assigned to Team Alpha",
        time: "15 min ago",
        type: "info",
      },
      {
        title: "Estimated restoration time",
        message: "Power expected to be restored in 2 hours",
        time: "20 min ago",
        type: "info",
      },
      ...commonNotifications,
    ],
    staff: [
      {
        title: "New incident assigned to you",
        message: "INC-2024-0031 requires your attention",
        time: "5 min ago",
        type: "warning",
      },
      {
        title: "Equipment checked out",
        message: "You have checked out Multimeter #4",
        time: "1 hour ago",
        type: "info",
      },
      ...commonNotifications,
    ],
    supervisor: [
      {
        title: "Team Alpha en route",
        message: "ETA to INC-2024-0032: 10 minutes",
        time: "5 min ago",
        type: "info",
      },
      {
        title: "SLA breach warning",
        message: "INC-2024-0030 approaching response time limit",
        time: "10 min ago",
        type: "warning",
      },
      ...commonNotifications,
    ],
    manager: [
      {
        title: "Monthly report ready",
        message: "Performance metrics for February are available",
        time: "1 hour ago",
        type: "info",
      },
      {
        title: "Resource allocation needed",
        message: "3 critical incidents require additional staffing",
        time: "2 hours ago",
        type: "warning",
      },
      ...commonNotifications,
    ],
    administrator: [
      {
        title: "System backup completed",
        message: "Daily backup finished successfully",
        time: "30 min ago",
        type: "success",
      },
      {
        title: "New user registrations",
        message: "5 new users pending approval",
        time: "1 hour ago",
        type: "info",
      },
      ...commonNotifications,
    ],
  };

  return roleSpecificNotifications[role] || commonNotifications;
};

export default function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  const stats = getStatsForRole(user.role);
  const recentIncidents = getIncidentsForRole(user.role);
  const notifications = getNotificationsForRole(user.role);

  const getGreeting = () => {
    const greetings: Record<string, string> = {
      customer: `Welcome back, ${user.name.split(" ")[0]}`,
      staff: `Good day, ${user.name.split(" ")[0]}`,
      supervisor: `Hello, ${user.name.split(" ")[0]}`,
      manager: `Welcome back, ${user.name.split(" ")[0]}`,
      administrator: `Welcome, ${user.name.split(" ")[0]}`,
    };
    return greetings[user.role] || `Welcome, ${user.name.split(" ")[0]}`;
  };

  const getSubheading = () => {
    const subheadings: Record<string, string> = {
      customer: "Here's the status of power service in your area.",
      staff: "Here are your assigned tasks and incidents.",
      supervisor: "Here's an overview of team operations today.",
      manager: "Here's what's happening with your power grid today.",
      administrator: "System overview and management dashboard.",
    };
    return subheadings[user.role] || "Dashboard overview.";
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Critical":
        return "bg-red-100 text-red-800";
      case "High":
        return "bg-orange-100 text-orange-800";
      case "Medium":
        return "bg-yellow-100 text-yellow-800";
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
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{getGreeting()}</h1>
        <p className="text-gray-600">{getSubheading()}</p>
      </div>

      {/* Role-specific info banner for new users */}
      {user.role === "customer" && (
        <Alert>
          <AlertDescription>
            <strong>Welcome to PowerGrid AI!</strong> As a customer, you can report incidents, track your reports, view outage maps, and access our knowledge base.
          </AlertDescription>
        </Alert>
      )}
      {user.role === "staff" && (
        <Alert>
          <AlertDescription>
            <strong>Field Operations Dashboard</strong> - View your assigned tasks, manage resources, and update incident statuses in real-time.
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                    <p className="text-xs text-gray-500">{stat.change}</p>
                  </div>
                  <div className={`${stat.bg} p-3 rounded-lg`}>
                    <Icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            {user.role === "customer" 
              ? "Report issues and track your incidents"
              : user.role === "staff"
              ? "Common tasks and operations"
              : "Frequently used functions"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link to="/report">
              <Button variant="outline" className="w-full h-24 flex flex-col gap-2">
                <FileText className="w-6 h-6" />
                <span className="text-sm">Report Incident</span>
              </Button>
            </Link>
            {user.role !== "customer" && (
              <Link to="/incidents">
                <Button variant="outline" className="w-full h-24 flex flex-col gap-2">
                  <Activity className="w-6 h-6" />
                  <span className="text-sm">
                    {user.role === "staff" ? "My Tasks" : "View Incidents"}
                  </span>
                </Button>
              </Link>
            )}
            <Link to="/map">
              <Button variant="outline" className="w-full h-24 flex flex-col gap-2">
                <MapPin className="w-6 h-6" />
                <span className="text-sm">Outage Map</span>
              </Button>
            </Link>
            {(user.role === "supervisor" || user.role === "manager" || user.role === "administrator") && (
              <Link to="/analytics">
                <Button variant="outline" className="w-full h-24 flex flex-col gap-2">
                  <TrendingUp className="w-6 h-6" />
                  <span className="text-sm">Analytics</span>
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Incidents */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {user.role === "customer" 
                  ? "My Reports" 
                  : user.role === "staff"
                  ? "Assigned to Me"
                  : "Recent Incidents"}
              </CardTitle>
              <Link to={user.role === "customer" ? "/report" : "/incidents"}>
                <Button variant="ghost" size="sm">
                  {user.role === "customer" ? "Report New" : "View All"}
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentIncidents.map((incident) => (
                <Link 
                  key={incident.id}
                  to={`/incidents/${incident.id}`}
                  className="block"
                >
                  <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{incident.id}</span>
                        <Badge className={getPriorityColor(incident.priority)} variant="secondary">
                          {incident.priority}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">{incident.type}</p>
                      <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                        <MapPin className="w-3 h-3" />
                        {incident.location}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={getStatusColor(incident.status)} variant="secondary">
                        {incident.status}
                      </Badge>
                      <span className="text-xs text-gray-500">{incident.time}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {notifications.map((notification, index) => (
                <div key={index} className="pb-4 border-b border-gray-200 last:border-0">
                  <div className="flex gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                      notification.type === "warning"
                        ? "bg-orange-500"
                        : notification.type === "success"
                        ? "bg-green-500"
                        : "bg-[#EAF3FC]0"
                    }`}></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                      <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{notification.time}</p>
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