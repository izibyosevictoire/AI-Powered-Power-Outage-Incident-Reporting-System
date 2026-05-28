import { NAV_ITEMS } from "../data/mockData";
import type { Incident, StatCardItem, User, UserRole } from "../types/app";

export type DashboardNotification = {
  id: string;
  title: string;
  message: string;
  tone: "info" | "warning" | "success";
};

type DashboardCopy = {
  greeting: (name: string) => string;
  subtitle: string;
  incidentsTitle: string;
  incidentsEmpty: string;
  notificationsTitle: string;
  notificationsEmpty: string;
};

const COPY: Record<UserRole, DashboardCopy> = {
  customer: {
    greeting: (name) => `Welcome back, ${name}`,
    subtitle: "Track your reported incidents and restoration updates.",
    incidentsTitle: "My incidents",
    incidentsEmpty: "You have not reported any incidents yet.",
    notificationsTitle: "Your updates",
    notificationsEmpty: "No updates on your reports right now.",
  },
  staff: {
    greeting: (name) => `Good day, ${name}`,
    subtitle: "Your assigned field work and incidents needing action.",
    incidentsTitle: "My work queue",
    incidentsEmpty: "No incidents are assigned to you at the moment.",
    notificationsTitle: "Task alerts",
    notificationsEmpty: "No new task alerts.",
  },
  supervisor: {
    greeting: (name) => `Hello, ${name}`,
    subtitle: "Team operations, dispatch priorities, and open outages.",
    incidentsTitle: "Priority incidents",
    incidentsEmpty: "No active incidents in the queue.",
    notificationsTitle: "Operations alerts",
    notificationsEmpty: "No operational alerts.",
  },
  administrator: {
    greeting: (name) => `Welcome, ${name}`,
    subtitle: "System-wide incident overview and management metrics.",
    incidentsTitle: "Recent incidents",
    incidentsEmpty: "No incidents recorded yet.",
    notificationsTitle: "System notifications",
    notificationsEmpty: "No system alerts.",
  },
};

function isOpen(incident: Incident) {
  return incident.status !== "Resolved" && incident.status !== "Closed";
}

function isAssignedToUser(incident: Incident, user: User) {
  const assignee = incident.assignedTo.toLowerCase();
  if (assignee === "unassigned") return false;
  const name = user.name.toLowerCase();
  const first = name.split(" ")[0] ?? name;
  return assignee.includes(name) || assignee.includes(first);
}

export function incidentsForRole(incidents: Incident[], user: User): Incident[] {
  if (user.role === "customer") {
    return incidents.filter(
      (incident) => incident.reporterEmail.toLowerCase() === user.email.toLowerCase(),
    );
  }
  if (user.role === "staff") {
    return incidents.filter(
      (incident) =>
        isAssignedToUser(incident, user) ||
        incident.status === "Assigned" ||
        (incident.status === "In Progress" && incident.assignedTo !== "Unassigned"),
    );
  }
  return incidents;
}

export function statsForRole(incidents: Incident[], user: User): StatCardItem[] {
  const scoped = incidentsForRole(incidents, user);
  const open = scoped.filter(isOpen);
  const resolved = scoped.filter((i) => i.status === "Resolved" || i.status === "Closed");
  const inProgress = scoped.filter((i) => i.status === "In Progress");
  const highPriority = scoped.filter((i) => i.priority === "High" || i.priority === "Critical");
  const unassigned = scoped.filter((i) => i.assignedTo === "Unassigned" && isOpen(i));

  switch (user.role) {
    case "customer":
      return [
        { title: "Open reports", value: String(open.length), hint: "Awaiting resolution", tone: "orange" },
        { title: "In progress", value: String(inProgress.length), hint: "Crews working", tone: "blue" },
        { title: "Resolved", value: String(resolved.length), hint: "Completed reports", tone: "green" },
        { title: "Total reported", value: String(scoped.length), hint: "All your incidents", tone: "purple" },
      ];
    case "staff":
      return [
        {
          title: "Assigned to me",
          value: String(scoped.filter((i) => isAssignedToUser(i, user) && isOpen(i)).length),
          hint: "Active assignments",
          tone: "blue",
        },
        { title: "In progress", value: String(inProgress.length), hint: "Currently working", tone: "orange" },
        { title: "Awaiting action", value: String(scoped.filter((i) => i.status === "Assigned").length), hint: "Ready to start", tone: "red" },
        { title: "Completed", value: String(resolved.length), hint: "Resolved incidents", tone: "green" },
      ];
    case "supervisor":
      return [
        { title: "Active outages", value: String(open.length), hint: "Open incidents", tone: "red" },
        { title: "Unassigned", value: String(unassigned.length), hint: "Need dispatch", tone: "orange" },
        { title: "High priority", value: String(highPriority.filter(isOpen).length), hint: "Urgent cases", tone: "red" },
        { title: "Resolved", value: String(resolved.length), hint: "Closed this cycle", tone: "green" },
      ];
    default:
      return [
        { title: "Total incidents", value: String(incidents.length), hint: "All records", tone: "blue" },
        { title: "Active", value: String(incidents.filter(isOpen).length), hint: "Open incidents", tone: "red" },
        { title: "High priority", value: String(incidents.filter((i) => (i.priority === "High" || i.priority === "Critical") && isOpen(i)).length), hint: "Needs attention", tone: "orange" },
        { title: "Resolved", value: String(incidents.filter((i) => i.status === "Resolved" || i.status === "Closed").length), hint: "Completed", tone: "green" },
      ];
  }
}

export function notificationsForRole(incidents: Incident[], user: User): DashboardNotification[] {
  const scoped = incidentsForRole(incidents, user);
  const items: DashboardNotification[] = [];

  if (user.role === "customer") {
    for (const incident of scoped) {
      if (incident.status === "In Progress") {
        items.push({
          id: `${incident.id}-progress`,
          title: "Work started on your report",
          message: `${incident.id} is being handled by ${incident.assignedTo}.`,
          tone: "info",
        });
      }
      if (incident.status === "Resolved" || incident.status === "Closed") {
        items.push({
          id: `${incident.id}-resolved`,
          title: "Incident resolved",
          message: `${incident.id} at ${incident.location} has been marked ${incident.status.toLowerCase()}.`,
          tone: "success",
        });
      }
      if ((incident.priority === "High" || incident.priority === "Critical") && isOpen(incident)) {
        items.push({
          id: `${incident.id}-priority`,
          title: "High priority report",
          message: `Your report ${incident.id} is flagged as ${incident.priority} priority.`,
          tone: "warning",
        });
      }
      if (incident.status === "Assigned") {
        items.push({
          id: `${incident.id}-assigned`,
          title: "Team assigned",
          message: `${incident.assignedTo} has been assigned to ${incident.id}.`,
          tone: "info",
        });
      }
    }
    return items.slice(0, 6);
  }

  if (user.role === "staff") {
    for (const incident of scoped.filter((i) => isAssignedToUser(i, user))) {
      if (incident.status === "Assigned") {
        items.push({
          id: `${incident.id}-new`,
          title: "New assignment",
          message: `${incident.id} (${incident.priority}) at ${incident.location} needs your attention.`,
          tone: "warning",
        });
      }
      if (incident.priority === "Critical" && isOpen(incident)) {
        items.push({
          id: `${incident.id}-critical`,
          title: "Critical incident",
          message: `${incident.id} requires immediate response.`,
          tone: "warning",
        });
      }
    }
    const pending = scoped.filter((i) => i.status === "Assigned" && !isAssignedToUser(i, user));
    if (pending.length > 0) {
      items.push({
        id: "pool-assigned",
        title: "Incidents awaiting pickup",
        message: `${pending.length} assigned incident(s) may need field coverage.`,
        tone: "info",
      });
    }
    return items.slice(0, 6);
  }

  if (user.role === "supervisor") {
    const unassigned = scoped.filter((i) => i.assignedTo === "Unassigned" && isOpen(i));
    if (unassigned.length > 0) {
      items.push({
        id: "unassigned",
        title: "Dispatch required",
        message: `${unassigned.length} incident(s) still unassigned.`,
        tone: "warning",
      });
    }
    for (const incident of scoped.filter((i) => i.priority === "Critical" && isOpen(i)).slice(0, 3)) {
      items.push({
        id: `${incident.id}-critical`,
        title: "Critical outage",
        message: `${incident.id} in ${incident.district} needs supervisor oversight.`,
        tone: "warning",
      });
    }
    for (const incident of scoped.filter((i) => i.status === "In Progress").slice(0, 2)) {
      items.push({
        id: `${incident.id}-active`,
        title: "Field work in progress",
        message: `${incident.assignedTo} is working on ${incident.id}.`,
        tone: "info",
      });
    }
    return items.slice(0, 6);
  }

  const critical = incidents.filter((i) => i.priority === "Critical" && isOpen(i));
  if (critical.length > 0) {
    items.push({
      id: "admin-critical",
      title: "Critical incidents active",
      message: `${critical.length} critical incident(s) across the network.`,
      tone: "warning",
    });
  }
  const unassigned = incidents.filter((i) => i.assignedTo === "Unassigned" && isOpen(i));
  if (unassigned.length > 0) {
    items.push({
      id: "admin-unassigned",
      title: "Unassigned queue",
      message: `${unassigned.length} open incident(s) without a team.`,
      tone: "warning",
    });
  }
  for (const incident of incidents.filter(isOpen).slice(0, 3)) {
    items.push({
      id: `${incident.id}-feed`,
      title: `Update: ${incident.status}`,
      message: `${incident.id} — ${incident.type} (${incident.district}).`,
      tone: "info",
    });
  }
  return items.slice(0, 6);
}

export function quickActionsForRole(role: UserRole) {
  const labels: Record<string, string> = {
    "/incidents": "View incidents",
    "/map": "Outage map",
    "/classification": "AI classification",
    "/monitoring": "Monitoring",
    "/resources": "Dispatch & resources",
    "/communications": "Communications",
    "/knowledge": "Knowledge base",
    "/users": "User management",
    "/analytics": "Analytics",
    "/reports": "Reports",
  };

  return NAV_ITEMS.filter(
    (item) => item.path !== "/dashboard" && item.path !== "/settings" && item.roles.includes(role),
  )
    .slice(0, 4)
    .map((item) => ({
      label: labels[item.path] ?? item.label,
      to: item.path,
    }));
}

export function dashboardCopyForRole(role: UserRole) {
  return COPY[role];
}

export function sortIncidentsForDashboard(incidents: Incident[], role: UserRole) {
  const priorityRank: Record<Incident["priority"], number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
  };

  return [...incidents].sort((a, b) => {
    if (role !== "customer") {
      const pr = priorityRank[a.priority] - priorityRank[b.priority];
      if (pr !== 0) return pr;
    }
    return b.reportedTime.localeCompare(a.reportedTime);
  });
}
