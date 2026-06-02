import { apiRequest } from "./api";
import { displayRoleToAssignable, toApiRole, type AdminAssignableRole } from "./roles";

export type { AdminAssignableRole } from "./roles";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  department: string;
  region: string;
  address: string;
}

export interface AccessControlPayload {
  roles: string[];
  permissions: { module: string; key: string; levels: number[] }[];
  users: AdminUser[];
}

export interface SecurityAuditPayload {
  logs: {
    id: string;
    timestamp: string;
    user: string;
    userEmail?: string;
    action: string;
    target: string;
    severity: string;
  }[];
  anomalies: { title: string; description: string; level: string }[];
  controls: { label: string; value: string }[];
}

export interface UpdatePermissionPayload {
  permissionKey: string;
  role: string;
  enabled: boolean;
}

export interface CreateUserByAdminPayload {
  fullName: string;
  email: string;
  role: AdminAssignableRole;
  phone: string;
  region?: string;
  department?: string;
  address?: string;
}

export interface CreateUserByAdminResponse {
  message: string;
  email: string;
  role: string;
}

export interface UpdateUserByAdminPayload {
  fullName: string;
  email: string;
  phone: string;
  role: AdminAssignableRole | string;
  region?: string;
  department?: string;
  address?: string;
}

export { displayRoleToAssignable };

export async function getUsersApi() {
  return apiRequest<AdminUser[]>("/api/v1/auth/users");
}

export async function updateUserByAdminApi(userId: string, payload: UpdateUserByAdminPayload) {
  const role =
    typeof payload.role === "string" && payload.role === "Administrator"
      ? "ADMINISTRATOR"
      : toApiRole(payload.role as AdminAssignableRole);

  return apiRequest<AdminUser>(`/api/v1/auth/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      role,
      region: payload.region ?? "",
      department: payload.department ?? "",
      address: payload.address ?? "",
    }),
  });
}

export async function deleteUserByAdminApi(userId: string) {
  return apiRequest<{ message: string }>(`/api/v1/auth/users/${userId}`, {
    method: "DELETE",
  });
}

export async function createUserByAdminApi(payload: CreateUserByAdminPayload) {
  return apiRequest<CreateUserByAdminResponse>("/api/v1/auth/users", {
    method: "POST",
    body: JSON.stringify({
      fullName: payload.fullName,
      email: payload.email,
      role: toApiRole(payload.role),
      phone: payload.phone,
      region: payload.region ?? "",
      department: payload.department ?? "",
      address: payload.address ?? "",
    }),
  });
}

export async function getAccessControlApi() {
  return apiRequest<AccessControlPayload>("/api/v1/auth/access-control");
}

export async function getSecurityAuditApi() {
  return apiRequest<SecurityAuditPayload>("/api/v1/auth/security-audit");
}

export async function getMyPermissionsApi() {
  return apiRequest<{ role: string; permissions: string[] }>("/api/v1/auth/me/permissions");
}

export async function updateAccessControlPermissionApi(payload: UpdatePermissionPayload) {
  return apiRequest<{ message: string; permissions: AccessControlPayload["permissions"] }>(
    "/api/v1/auth/access-control/permissions",
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}
