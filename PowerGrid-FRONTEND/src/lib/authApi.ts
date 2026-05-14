import { apiRequest } from "./api";
import type { User, UserRole } from "../types/app";

type AuthApiResponse = {
  userId: string;
  fullName: string;
  email: string;
  role: "CUSTOMER" | "STAFF" | "SUPERVISOR" | "ADMINISTRATOR";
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
  };
}

export async function loginApi(email: string, password: string): Promise<User> {
  const response = await apiRequest<AuthApiResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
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
