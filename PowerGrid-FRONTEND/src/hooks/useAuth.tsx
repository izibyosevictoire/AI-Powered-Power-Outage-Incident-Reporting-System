import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import type { User } from "../types/app";
import { fetchMyPermissionsApi, loginApi, registerApi, resendVerificationApi, verifyEmailApi } from "../lib/authApi";
import { hasPermission as checkPermission } from "../lib/permissions";
import {
  AUTH_STORAGE_KEY,
  bumpLoginFormResetKey,
  clearStoredUser,
  readStoredUser,
  writeStoredUser,
} from "../lib/authStorage";
import { normalizeRole } from "../lib/roles";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string; mustChangePassword?: boolean }>;
  establishSession: (user: User) => void;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: User["role"];
    phone?: string;
    region?: string;
    department?: string;
  }) => Promise<{ ok: boolean; message?: string; verificationRequired?: boolean; email?: string }>;
  verifyEmail: (email: string, code: string) => Promise<{ ok: boolean; message?: string }>;
  resendVerification: (email: string) => Promise<{ ok: boolean; message?: string }>;
  logout: () => void;
  updateSessionProfile: (patch: { name?: string; phone?: string; department?: string }) => void;
  refreshPermissions: () => Promise<void>;
  hasPermission: (key: string) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

function normalizeUser(user: User): User {
  return { ...user, role: normalizeRole(user.role), permissions: user.permissions ?? [] };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(() => readStoredUser());

  const refreshPermissions = useCallback(async () => {
    try {
      const data = await fetchMyPermissionsApi();
      setUser((current) => {
        if (!current) return current;
        const next = normalizeUser({ ...current, permissions: data.permissions });
        writeStoredUser(next);
        return next;
      });
    } catch {
      // Keep existing permissions if refresh fails.
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    if (!user.permissions || user.permissions.length === 0) {
      void refreshPermissions();
    }
    const timer = window.setInterval(() => void refreshPermissions(), 15000);
    return () => window.clearInterval(timer);
  }, [user?.email, refreshPermissions]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login: async (email, password) => {
        try {
          const account = await loginApi(email, password);
          const normalizedUser = normalizeUser(account);
          if (normalizedUser.mustChangePassword) {
            return { ok: true, mustChangePassword: true };
          }
          setUser(normalizedUser);
          writeStoredUser(normalizedUser);
          return { ok: true };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Login failed.";
          return { ok: false, message };
        }
      },
      establishSession: (sessionUser) => {
        const normalizedUser = normalizeUser({ ...sessionUser, mustChangePassword: false });
        setUser(normalizedUser);
        writeStoredUser(normalizedUser);
        void refreshPermissions();
      },
      register: async ({ name, email, password, role, phone, region, department }) => {
        try {
          const account = await registerApi({
            name,
            email,
            password,
            role,
            phone,
            region,
            department,
          });
          return { ok: true, verificationRequired: true, email: account.email };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to create account.";
          return { ok: false, message };
        }
      },
      verifyEmail: async (email, code) => {
        try {
          const response = await verifyEmailApi(email, code);
          return { ok: true, message: response.message };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to verify email.";
          return { ok: false, message };
        }
      },
      resendVerification: async (email) => {
        try {
          const response = await resendVerificationApi(email);
          return { ok: true, message: response.message };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unable to resend verification code.";
          return { ok: false, message };
        }
      },
      logout: () => {
        setUser(null);
        clearStoredUser();
        bumpLoginFormResetKey();
      },
      updateSessionProfile: (patch) => {
        setUser((current) => {
          if (!current) return current;
          const next = normalizeUser({
            ...current,
            ...(patch.name !== undefined ? { name: patch.name } : {}),
            ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
            ...(patch.department !== undefined ? { department: patch.department } : {}),
          });
          writeStoredUser(next);
          return next;
        });
      },
      refreshPermissions,
      hasPermission: (key) => checkPermission(user?.permissions, key),
    }),
    [user, refreshPermissions],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}

export { AUTH_STORAGE_KEY };
