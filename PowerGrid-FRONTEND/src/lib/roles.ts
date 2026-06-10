/** Canonical portal roles  -  exactly four. */
export const USER_ROLES = ["customer", "technician", "supervisor", "administrator"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type AdminAssignableRole = "customer" | "technician" | "supervisor";

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

/** Normalize any stored/API string to one of the four roles. */
export function normalizeRole(role: string | undefined | null): UserRole {
  const value = (role ?? "").trim().toLowerCase();
  if (value === "technician" || value === "staff") return "technician";
  if (value === "supervisor") return "supervisor";
  if (value === "administrator" || value === "admin" || value === "manager") return "administrator";
  return "customer";
}

export function roleLabel(role: UserRole): string {
  switch (role) {
    case "technician":
      return "Technician";
    case "supervisor":
      return "Supervisor";
    case "administrator":
      return "Administrator";
    default:
      return "Customer";
  }
}

export function toApiRole(role: UserRole | AdminAssignableRole): "CUSTOMER" | "STAFF" | "SUPERVISOR" | "ADMINISTRATOR" {
  if (role === "technician") return "STAFF";
  if (role === "supervisor") return "SUPERVISOR";
  if (role === "administrator") return "ADMINISTRATOR";
  return "CUSTOMER";
}

export function fromApiRole(role: string): UserRole {
  const normalized = role.trim().toUpperCase();
  if (normalized === "STAFF" || normalized === "TECHNICIAN") return "technician";
  if (normalized === "SUPERVISOR") return "supervisor";
  if (normalized === "ADMINISTRATOR") return "administrator";
  return "customer";
}

export function displayRoleToAssignable(role: string): AdminAssignableRole {
  const normalized = role.trim().toLowerCase();
  if (normalized === "technician" || normalized === "staff") return "technician";
  if (normalized === "supervisor") return "supervisor";
  return "customer";
}
