import type { Incident, NavItem, UserRole } from "../types/app";

export const NAV_ITEMS: NavItem[] = [
  { path: "/dashboard", label: "Dashboard", roles: ["customer", "staff", "supervisor", "administrator"] },
  { path: "/report", label: "Report Incident", roles: ["customer", "staff", "supervisor", "administrator"] },
  { path: "/incidents", label: "Incidents", roles: ["customer", "staff", "supervisor", "administrator"] },
  { path: "/map", label: "Outage Map", roles: ["customer", "staff", "supervisor", "administrator"] },
  { path: "/classification", label: "AI Classification", roles: ["staff", "supervisor", "administrator"] },
  { path: "/monitoring", label: "Monitoring", roles: ["staff", "supervisor", "administrator"] },
  { path: "/analytics", label: "Analytics", roles: ["supervisor", "administrator"] },
  { path: "/predictive", label: "Predictive", roles: ["supervisor", "administrator"] },
  { path: "/rca", label: "Root Cause", roles: ["staff", "supervisor", "administrator"] },
  { path: "/resources", label: "Dispatch & Resources", roles: ["staff", "supervisor", "administrator"] },
  { path: "/communications", label: "Communications", roles: ["staff", "supervisor", "administrator"] },
  { path: "/knowledge", label: "Knowledge Base", roles: ["customer", "staff", "supervisor", "administrator"] },
  { path: "/users", label: "User Management", roles: ["administrator"] },
  { path: "/access-control", label: "Access Control", roles: ["administrator"] },
  { path: "/security-audit", label: "Security & Audit", roles: ["administrator"] },
  { path: "/settings", label: "Settings", roles: ["customer", "staff", "supervisor", "administrator"] },
];

export const INCIDENTS: Incident[] = [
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
    reporterEmail: "john.customer@powergrid.rw",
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
    reporterEmail: "alice.brown@powergrid.rw",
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
    reporterEmail: "bob.smith@powergrid.rw",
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
    reporterEmail: "carol.white@powergrid.rw",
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
    reporterEmail: "john.customer@powergrid.rw",
  },
];

export function statsByRole(role: UserRole) {
  type RoleStat = { title: string; value: string; hint: string; tone: "blue" | "green" | "red" | "orange" | "purple" | "slate" };

  if (role === "customer") {
    const stats: RoleStat[] = [
      { title: "Active Outages", value: "12", hint: "-3 from yesterday", tone: "red" },
      { title: "Resolved Today", value: "28", hint: "+15% from yesterday", tone: "green" },
      { title: "My Reports", value: "3", hint: "Active incidents", tone: "blue" },
      { title: "Avg Resolution", value: "2.5 hrs", hint: "For my area", tone: "purple" },
    ];
    return stats;
  }
  if (role === "staff") {
    const stats: RoleStat[] = [
      { title: "Active Outages", value: "12", hint: "-3 from yesterday", tone: "red" },
      { title: "Resolved Today", value: "28", hint: "+15% from yesterday", tone: "green" },
      { title: "Assigned to Me", value: "5", hint: "Pending tasks", tone: "blue" },
      { title: "Completed Today", value: "8", hint: "+2 from yesterday", tone: "purple" },
    ];
    return stats;
  }
  if (role === "supervisor") {
    const stats: RoleStat[] = [
      { title: "Active Outages", value: "12", hint: "-3 from yesterday", tone: "red" },
      { title: "Resolved Today", value: "28", hint: "+15% from yesterday", tone: "green" },
      { title: "Team Performance", value: "92%", hint: "+5% this week", tone: "blue" },
      { title: "Active Teams", value: "6", hint: "In the field", tone: "purple" },
    ];
    return stats;
  }
  const stats: RoleStat[] = [
    { title: "Active Outages", value: "12", hint: "-3 from yesterday", tone: "red" },
    { title: "Resolved Today", value: "28", hint: "+15% from yesterday", tone: "green" },
    { title: "System Health", value: "98%", hint: "All systems operational", tone: "blue" },
    { title: "Total Users", value: "342", hint: "+12 this month", tone: "purple" },
  ];
  return stats;
}
