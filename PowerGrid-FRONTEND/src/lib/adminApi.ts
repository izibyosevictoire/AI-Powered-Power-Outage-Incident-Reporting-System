import { apiRequest } from "./api";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  department: string;
  region: string;
}

export interface AccessControlPayload {
  roles: string[];
  permissions: { module: string; key: string; levels: number[] }[];
  users: AdminUser[];
}

export interface SecurityAuditPayload {
  logs: { id: string; timestamp: string; user: string; action: string; target: string; severity: string }[];
  anomalies: { title: string; description: string; level: string }[];
  controls: { label: string; value: string }[];
}

export async function getUsersApi() {
  return apiRequest<AdminUser[]>("/api/v1/auth/users");
}

export async function getAccessControlApi() {
  return apiRequest<AccessControlPayload>("/api/v1/auth/access-control");
}

export async function getSecurityAuditApi() {
  return apiRequest<SecurityAuditPayload>("/api/v1/auth/security-audit");
}
