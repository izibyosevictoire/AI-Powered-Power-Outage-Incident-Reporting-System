import type { User } from "../types/app";

export const AUTH_STORAGE_KEY = "powergrid-auth-user";
export const LOGIN_FORM_RESET_KEY = "powergrid-login-form-reset";

export function bumpLoginFormResetKey() {
  sessionStorage.setItem(LOGIN_FORM_RESET_KEY, String(Date.now()));
}

export function readLoginFormResetKey() {
  return sessionStorage.getItem(LOGIN_FORM_RESET_KEY) ?? "";
}

function normalizeRole(role: string): User["role"] {
  if (role === "manager") return "administrator";
  if (role === "staff" || role === "supervisor" || role === "administrator") return role;
  return "customer";
}

export function isValidStoredUser(value: unknown): value is User {
  if (!value || typeof value !== "object") return false;
  const user = value as Partial<User>;
  return (
    typeof user.id === "string" &&
    user.id.length > 0 &&
    typeof user.email === "string" &&
    user.email.includes("@") &&
    typeof user.name === "string" &&
    user.name.length > 0 &&
    typeof user.role === "string" &&
    user.role.length > 0
  );
}

export function readStoredUser(): User | null {
  try {
    const saved = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as unknown;
    if (!isValidStoredUser(parsed)) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    const normalized: User = { ...parsed, role: normalizeRole(parsed.role) };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function writeStoredUser(user: User) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
}

export function clearStoredUser() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}
