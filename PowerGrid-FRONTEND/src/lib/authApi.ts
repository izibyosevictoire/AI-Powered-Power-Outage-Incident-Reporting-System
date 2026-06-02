import { apiRequest } from "./api";
import type { User, UserRole } from "../types/app";
import { fromApiRole, normalizeRole, toApiRole } from "./roles";

type AuthApiResponse = {
  userId: string;
  fullName: string;
  email: string;
  role: "CUSTOMER" | "STAFF" | "SUPERVISOR" | "ADMINISTRATOR";
  phone?: string | null;
  department?: string | null;
  region?: string | null;
  emailVerified?: boolean | null;
  mustChangePassword?: boolean | null;
  permissions?: string[] | null;
};

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  department?: string;
  region?: string;
}

function mapAuthUser(payload: AuthApiResponse): User {
  return {
    id: payload.userId,
    name: payload.fullName,
    email: payload.email,
    role: fromApiRole(String(payload.role)),
    phone: payload.phone ?? undefined,
    department: payload.department ?? undefined,
    mustChangePassword: Boolean(payload.mustChangePassword),
    permissions: Array.isArray(payload.permissions) ? payload.permissions : [],
  };
}

export async function fetchMyPermissionsApi() {
  return apiRequest<{ role: string; permissions: string[] }>("/api/v1/auth/me/permissions");
}

export async function loginApi(email: string, password: string): Promise<User> {
  const response = await apiRequest<AuthApiResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return mapAuthUser(response);
}

export async function completeFirstLoginPasswordApi(payload: {
  email: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const response = await apiRequest<{
    message: string;
    email: string;
    verificationRequired: string | boolean;
  }>("/api/v1/auth/first-login/password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    message: response.message,
    email: response.email,
    verificationRequired:
      response.verificationRequired === true || response.verificationRequired === "true",
  };
}

export async function registerApi(payload: RegisterPayload): Promise<User> {
  const response = await apiRequest<AuthApiResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({
      fullName: payload.name,
      email: payload.email,
      password: payload.password,
      role: toApiRole(payload.role),
      phone: payload.phone,
      department: payload.department,
      region: payload.region,
    }),
  });
  return mapAuthUser(response);
}

export async function verifyEmailApi(email: string, code: string) {
  return apiRequest<{ message: string }>("/api/v1/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
}

export async function resendVerificationApi(email: string) {
  return apiRequest<{ message: string }>("/api/v1/auth/resend-verification", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function requestForgotPasswordApi(email: string) {
  return apiRequest<{ message: string }>("/api/v1/auth/forgot-password/request", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetForgotPasswordApi(payload: {
  email: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}) {
  return apiRequest<{ message: string }>("/api/v1/auth/forgot-password/reset", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
