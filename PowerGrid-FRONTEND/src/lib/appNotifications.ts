import { listIncidentsApi } from "./incidentApi";
import {
  getAssignmentNotificationsApi,
  getMyTeamsApi,
  type AssignmentNotificationItem,
} from "./operationsApi";
import {
  incidentsForRole,
  isAssignedToTeam,
  notificationsForRole,
  type DashboardNotification,
} from "./dashboardRoleConfig";
import type { Incident, User } from "../types/app";

export type AppNotification = DashboardNotification & {
  href?: string;
  time?: string;
};

function resolveSlaHours(priority: Incident["priority"]) {
  if (priority === "Critical") return 2;
  if (priority === "High") return 4;
  if (priority === "Medium") return 6;
  return 8;
}

function isOpen(incident: Incident) {
  return incident.status !== "Resolved" && incident.status !== "Closed";
}

function incidentHref(incidentId: string) {
  return `/incidents/${incidentId}`;
}

/** Notification keys: `{routeKey}-suffix` -> route key (UUID or INC-n). */
function incidentIdFromKey(key: string) {
  const uuidMatch = key.match(
    /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:-|$)/i,
  );
  if (uuidMatch) return uuidMatch[1];
  const incMatch = key.match(/^(INC-\d+)(?:-|$)/i);
  if (incMatch) return incMatch[1];
  return null;
}

function mapWithLinks(items: DashboardNotification[]): AppNotification[] {
  return items.map((item) => {
    const incidentId = incidentIdFromKey(item.id);
    return {
      ...item,
      href: incidentId ? incidentHref(incidentId) : item.id === "unassigned" || item.id === "pool-assigned" ? "/resources" : undefined,
    };
  });
}

function staffDeadlineNotifications(incidents: Incident[], user: User, teamNames: string[]): AppNotification[] {
  const items: AppNotification[] = [];
  const now = Date.now();

  for (const incident of incidents.filter((i) => isAssignedToTeam(i, teamNames))) {
    const reportedAt = new Date(incident.reportedTime).getTime();
    if (Number.isNaN(reportedAt)) continue;

    const deadlineAt = reportedAt + resolveSlaHours(incident.priority) * 60 * 60 * 1000;
    const remainingMs = deadlineAt - now;
    const remainingMinutes = Math.round(remainingMs / 60000);

    if (remainingMs <= 0 && isOpen(incident)) {
      items.push({
        id: `${incident.id}-deadline-passed`,
        title: "SLA deadline passed",
        message: `${incident.referenceNumber} is overdue. Update status immediately.`,
        tone: "warning",
        href: incidentHref(incident.id),
      });
    } else if (remainingMinutes <= 60 && isOpen(incident)) {
      items.push({
        id: `${incident.id}-deadline-soon`,
        title: "SLA deadline soon",
        message: `${incident.referenceNumber} deadline in ${Math.max(0, remainingMinutes)} minutes.`,
        tone: "warning",
        href: incidentHref(incident.id),
      });
    }
  }

  return items;
}

const TONE_RANK: Record<AppNotification["tone"], number> = {
  warning: 0,
  info: 1,
  success: 2,
};

function mapAssignmentNotifications(items: AssignmentNotificationItem[]): AppNotification[] {
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    message: item.message,
    tone: item.tone,
    time: item.time,
    href: item.incidentId ? incidentHref(item.incidentId) : undefined,
  }));
}

export function buildAppNotifications(
  incidents: Incident[],
  user: User,
  options?: { teamNames?: string[]; assignmentAlerts?: AssignmentNotificationItem[] },
): AppNotification[] {
  const teamNames = options?.teamNames ?? [];
  const merged: AppNotification[] = [
    ...mapWithLinks(notificationsForRole(incidents, user, teamNames)),
    ...mapAssignmentNotifications(options?.assignmentAlerts ?? []),
  ];

  if (user.role === "technician") {
    merged.push(...staffDeadlineNotifications(incidents, user, teamNames));
  }

  const seen = new Set<string>();
  const unique = merged.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  unique.sort((a, b) => TONE_RANK[a.tone] - TONE_RANK[b.tone]);

  return unique.slice(0, 15);
}

const READ_STORAGE_PREFIX = "powergrid-notifications-read";

export function loadReadNotificationIds(email: string) {
  try {
    const raw = localStorage.getItem(`${READ_STORAGE_PREFIX}:${email.toLowerCase()}`);
    if (!raw) return new Set<string>();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set<string>();
  }
}

export function saveReadNotificationIds(email: string, ids: Set<string>) {
  localStorage.setItem(`${READ_STORAGE_PREFIX}:${email.toLowerCase()}`, JSON.stringify([...ids]));
}

export async function fetchAppNotifications(user: User, existingIncidents?: Incident[]): Promise<AppNotification[]> {
  const incidents = existingIncidents ?? (await listIncidentsApi());
  let teamNames: string[] = [];
  let assignmentAlerts: AssignmentNotificationItem[] = [];
  if (user.role === "technician") {
    try {
      const [teams, alerts] = await Promise.all([getMyTeamsApi(), getAssignmentNotificationsApi()]);
      teamNames = teams;
      assignmentAlerts = alerts;
    } catch {
      teamNames = [];
      assignmentAlerts = [];
    }
  }
  return buildAppNotifications(incidents, user, { teamNames, assignmentAlerts });
}

export function notificationBellSubtitle(role: User["role"]) {
  switch (role) {
    case "customer":
      return "Updates on your reports";
    case "technician":
      return "Assignments & SLA timers";
    case "supervisor":
      return "Dispatch & field updates";
    default:
      return "Network & comms overview";
  }
}

export function notificationBellFooterPath(role: User["role"]) {
  switch (role) {
    case "customer":
      return "/incidents";
    case "technician":
      return "/resources";
    case "supervisor":
      return "/map";
    case "administrator":
      return "/reports";
    default:
      return "/dashboard";
  }
}
