import { apiRequest } from "./api";

export interface SettingsPayload {
  role?: string;
  profile: {
    fullName: string;
    email: string;
    phone: string;
    department: string;
    region: string;
    address: string;
  };
  notifications: {
    notifyAssignments: boolean;
    notifyStatusUpdates: boolean;
    notifyTeamMentions: boolean;
    notifyDailySummary: boolean;
    notifyCriticalSms: boolean;
  };
  system: {
    autoSaveDrafts: boolean;
    offlineMode: boolean;
    aiClassification: boolean;
    predictiveAnalytics: boolean;
    smartRecommendations: boolean;
  };
  audit: { id: string; timestamp: string; action: string }[];
}

export async function getSettingsApi() {
  return apiRequest<SettingsPayload>("/api/v1/auth/settings");
}

export async function updateSettingsProfileApi(payload: {
  fullName: string;
  phone: string;
  department: string;
  region: string;
  address?: string;
}) {
  return apiRequest<SettingsPayload>("/api/v1/auth/settings/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function updateSettingsPreferencesApi(payload: SettingsPayload["notifications"] & SettingsPayload["system"]) {
  return apiRequest<SettingsPayload>("/api/v1/auth/settings/preferences", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function updateSettingsPasswordApi(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  return apiRequest<{ message: string }>("/api/v1/auth/settings/password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getSettingsAuditApi() {
  return apiRequest<{ id: string; timestamp: string; action: string }[]>("/api/v1/auth/settings/audit");
}
