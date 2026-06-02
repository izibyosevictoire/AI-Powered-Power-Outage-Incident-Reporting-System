import type { Incident, NavItem, UserRole } from "../types/app";

export const NAV_ITEMS: NavItem[] = [
  { path: "/dashboard", label: "Dashboard", roles: ["customer", "technician", "supervisor", "administrator"], permission: "dashboard.view" },
  { path: "/incidents", label: "Incidents", roles: ["customer", "technician", "supervisor", "administrator"], permission: "incident.track" },
  { path: "/map", label: "Outage Map", roles: ["customer", "technician", "supervisor", "administrator"], permission: "dashboard.view" },
  { path: "/reports", label: "Overall Reports", roles: ["supervisor", "administrator"], permission: "reports.overall.generate" },
  { path: "/analytics", label: "Analytics", roles: ["supervisor", "administrator"], permission: "reports.operational.generate" },
  { path: "/predictive", label: "Predictive Analytics", roles: ["supervisor", "administrator"], permission: "reports.operational.generate" },
  { path: "/resources", label: "Dispatch & Resources", roles: ["supervisor", "administrator"], permission: "teams.manage" },
  { path: "/knowledge", label: "Knowledge Base", roles: ["customer"], permission: "knowledge.read" },
  { path: "/users", label: "User Management", roles: ["administrator"], permission: "users.manage" },
  { path: "/access-control", label: "Access Control", roles: ["administrator"], permission: "roles.permissions.assign" },
  { path: "/security-audit", label: "Security & Audit", roles: ["administrator"], permission: "audit.view" },
  { path: "/settings", label: "Settings", roles: ["customer", "technician", "supervisor", "administrator"] },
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

export function incidentsForRole(incidents: Incident[], role: UserRole, email?: string) {
  if (role === "customer" && email) {
    return incidents.filter((i) => i.reporterEmail.toLowerCase() === email.toLowerCase());
  }
  return incidents;
}
