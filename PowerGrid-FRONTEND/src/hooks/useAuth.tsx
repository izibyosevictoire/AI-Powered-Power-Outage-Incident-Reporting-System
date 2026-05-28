import { createContext, useContext, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import type { User } from "../types/app";
import { loginApi, registerApi, resendVerificationApi, verifyEmailApi } from "../lib/authApi";
import {
  AUTH_STORAGE_KEY,
  bumpLoginFormResetKey,
  clearStoredUser,
  readStoredUser,
  writeStoredUser,
} from "../lib/authStorage";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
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
}

const AuthContext = createContext<AuthState | null>(null);

function normalizeUser(user: User): User {
  const role =
    user.role === "manager"
      ? "administrator"
      : user.role === "staff" || user.role === "supervisor" || user.role === "administrator"
        ? user.role
        : "customer";
  return { ...user, role };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(() => readStoredUser());

  const value = useMemo<AuthState>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login: async (email, password) => {
        try {
          const account = await loginApi(email, password);
          const normalizedUser = normalizeUser(account);
          setUser(normalizedUser);
          writeStoredUser(normalizedUser);
          return { ok: true };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Login failed.";
          return { ok: false, message };
        }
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
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}

export { AUTH_STORAGE_KEY };
