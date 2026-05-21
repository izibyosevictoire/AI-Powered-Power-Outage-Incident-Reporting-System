import { createContext, useContext, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import type { User } from "../types/app";
import { registerApi, requestLoginOtpApi, resendVerificationApi, verifyEmailApi, verifyLoginOtpApi } from "../lib/authApi";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string; otpRequired?: boolean }>;
  verifyLoginOtp: (email: string, otp: string) => Promise<{ ok: boolean; message?: string }>;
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

const STORAGE_KEY = "powergrid-auth-user";
const AuthContext = createContext<AuthState | null>(null);

function normalizeRole(role: string): User["role"] {
  if (role === "manager") return "administrator";
  if (role === "staff" || role === "supervisor" || role === "administrator") return role;
  return "customer";
}

function normalizeUser(user: User): User {
  return {
    ...user,
    role: normalizeRole(user.role),
  };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed = normalizeUser(JSON.parse(saved) as User);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    return parsed;
  });

  const value = useMemo<AuthState>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login: async (email, password) => {
        try {
          const response = await requestLoginOtpApi(email, password);
          return { ok: true, message: response.message, otpRequired: true };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Login failed.";
          return { ok: false, message };
        }
      },
      verifyLoginOtp: async (email, otp) => {
        try {
          const account = await verifyLoginOtpApi(email, otp);
          const normalizedUser = normalizeUser(account);
          setUser(normalizedUser);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedUser));
          return { ok: true };
        } catch (error) {
          const message = error instanceof Error ? error.message : "OTP verification failed.";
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
        localStorage.removeItem(STORAGE_KEY);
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
