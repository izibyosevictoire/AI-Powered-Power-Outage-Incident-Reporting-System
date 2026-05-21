import { apiRequest } from "./api";
import type { User, UserRole } from "../types/app";

type AuthApiResponse = {
  userId: string;
  fullName: string;
  email: string;
  role: "CUSTOMER" | "STAFF" | "SUPERVISOR" | "ADMINISTRATOR";
  phone?: string | null;
  department?: string | null;
  region?: string | null;
  emailVerified?: boolean | null;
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

function toApiRole(role: UserRole) {
  if (role === "administrator") return "ADMINISTRATOR";
  if (role === "supervisor") return "SUPERVISOR";
  if (role === "staff") return "STAFF";
  return "CUSTOMER";
}

function toUserRole(role: AuthApiResponse["role"]): UserRole {
  if (role === "ADMINISTRATOR") return "administrator";
  if (role === "SUPERVISOR") return "supervisor";
  if (role === "STAFF") return "staff";
  return "customer";
}

function mapAuthUser(payload: AuthApiResponse): User {
  return {
    id: payload.userId,
    name: payload.fullName,
    email: payload.email,
    role: toUserRole(payload.role),
    phone: payload.phone ?? undefined,
    department: payload.department ?? undefined,
  };
}

export async function loginApi(email: string, password: string): Promise<User> {
  const response = await apiRequest<AuthApiResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return mapAuthUser(response);
}

export async function requestLoginOtpApi(email: string, password: string) {
  return apiRequest<{ message: string }>("/api/v1/auth/login/request-otp", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function verifyLoginOtpApi(email: string, otp: string): Promise<User> {
  const response = await apiRequest<AuthApiResponse>("/api/v1/auth/login/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });
  return mapAuthUser(response);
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
