import type { UserRole } from "../types/app";
import type { SettingsPayload } from "./settingsApi";

export type SettingsTab = "profile" | "notifications" | "security" | "audit" | "system";

type ToggleKey = keyof SettingsPayload["notifications"] | keyof SettingsPayload["system"];

export type SettingsToggleOption = {
  key: ToggleKey;
  label: string;
  description: string;
};

export function settingsTabsForRole(role: UserRole): SettingsTab[] {
  if (role === "customer") return ["profile", "notifications", "security", "audit"];
  if (role === "administrator") return ["profile", "notifications", "security", "audit", "system"];
  return ["profile", "notifications", "security", "audit"];
}

export function notificationOptionsForRole(role: UserRole): SettingsToggleOption[] {
  if (role === "customer") {
    return [
      {
        key: "notifyStatusUpdates",
        label: "Status updates on my reports",
        description: "Get notified when your incident moves to a new status.",
      },
      {
        key: "notifyDailySummary",
        label: "Daily summary email",
        description: "A once-per-day recap of your open and resolved reports.",
      },
      {
        key: "notifyCriticalSms",
        label: "Critical alerts by SMS",
        description: "SMS for urgent updates on your incidents (when SMS is enabled).",
      },
    ];
  }

  if (role === "technician") {
    return [
      {
        key: "notifyAssignments",
        label: "New assignments",
        description: "Alerts when an incident is assigned to you.",
      },
      {
        key: "notifyStatusUpdates",
        label: "Status updates",
        description: "Changes on incidents you are working on.",
      },
      {
        key: "notifyTeamMentions",
        label: "Team mentions",
        description: "When your name appears in internal updates.",
      },
      {
        key: "notifyDailySummary",
        label: "Daily summary",
        description: "End-of-day workload summary.",
      },
      {
        key: "notifyCriticalSms",
        label: "Critical SMS alerts",
        description: "SMS for critical priority incidents.",
      },
    ];
  }

  return [
    {
      key: "notifyAssignments",
      label: "Assignment notifications",
      description: "When crews or technicians are assigned to incidents.",
    },
    {
      key: "notifyStatusUpdates",
      label: "Status updates",
      description: "Incident lifecycle changes across your region.",
    },
    {
      key: "notifyTeamMentions",
      label: "Team mentions",
      description: "Internal mentions and hand-offs.",
    },
    {
      key: "notifyDailySummary",
      label: "Daily operations summary",
      description: "Daily email with open incident counts.",
    },
    {
      key: "notifyCriticalSms",
      label: "Critical SMS alerts",
      description: "SMS for critical incidents.",
    },
  ];
}

export function systemOptionsForRole(role: UserRole): SettingsToggleOption[] {
  if (role !== "administrator") return [];
  return [
    {
      key: "autoSaveDrafts",
      label: "Auto-save drafts",
      description: "Keep unsaved report and message drafts.",
    },
    {
      key: "offlineMode",
      label: "Offline mode",
      description: "Queue actions when connectivity is limited.",
    },
    {
      key: "aiClassification",
      label: "AI incident classification",
      description: "Automatic type suggestions for new incidents.",
    },
    {
      key: "predictiveAnalytics",
      label: "Predictive analytics",
      description: "Risk and forecast modules in the dashboard.",
    },
    {
      key: "smartRecommendations",
      label: "Smart recommendations",
      description: "AI assistant tips in operations views.",
    },
  ];
}
