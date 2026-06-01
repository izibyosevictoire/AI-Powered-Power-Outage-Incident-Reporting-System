import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AlertCircle } from "lucide-react";
import { AuthWelcomePanel } from "../components/auth/AuthWelcomePanel";
import { ForgotPasswordDialog } from "../components/auth/ForgotPasswordDialog";
import {
  authAlertErrorClass,
  authInputClass,
  authLabelClass,
  authActionLinkClass,
  authFooterTextClass,
  authTextButtonClass,
  authPrimaryButtonClass,
  authTitleClass,
} from "../components/auth/authUi";
import { BrandLogo } from "../components/brand/BrandLogo";
import { FirstLoginDialog } from "../components/auth/FirstLoginDialog";
import { PasswordField } from "../components/common/PasswordField";
import { useAuth } from "../hooks/useAuth";

const FORM_CLEAR_MS = 45_000;

function clearLoginFields(
  setEmail: (value: string) => void,
  setPassword: (value: string) => void,
  setError: (value: string) => void,
) {
  setEmail("");
  setPassword("");
  setError("");
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, establishSession, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [forgotOpen, setForgotOpen] = useState(
    Boolean((location.state as { openForgot?: boolean } | null)?.openForgot),
  );
  const [firstLoginOpen, setFirstLoginOpen] = useState(false);
  const [firstLoginCredentials, setFirstLoginCredentials] = useState<{ email: string; currentPassword: string } | null>(
    null,
  );
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  const clearFirstLoginFlow = useCallback(() => {
    setFirstLoginOpen(false);
    setFirstLoginCredentials(null);
  }, []);

  const resetForm = useCallback(() => {
    clearLoginFields(setEmail, setPassword, setError);
    clearFirstLoginFlow();
  }, [clearFirstLoginFlow]);

  const isFirstLoginActive = firstLoginOpen || Boolean(firstLoginCredentials);

  useEffect(() => {
    if (isAuthenticated) navigate(redirectTo, { replace: true });
  }, [isAuthenticated, navigate, redirectTo]);

  useEffect(() => {
    if (location.pathname !== "/login") return;
    if (isFirstLoginActive) return;
    clearLoginFields(setEmail, setPassword, setError);
  }, [location.pathname, location.key, isFirstLoginActive]);

  useEffect(() => {
    const state = location.state as { openForgot?: boolean; from?: string } | null;
    if (!state?.openForgot) return;
    setForgotOpen(true);
    navigate("/login", { replace: true, state: state.from ? { from: state.from } : null });
  }, [location.state, navigate]);

  useEffect(() => {
    if (isFirstLoginActive) return;
    if (!email && !password && !error) return;
    const timer = window.setTimeout(() => {
      clearLoginFields(setEmail, setPassword, setError);
    }, FORM_CLEAR_MS);
    return () => window.clearTimeout(timer);
  }, [email, password, error, isFirstLoginActive]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-[13px]">
      <div className="w-full max-w-3xl overflow-hidden rounded-[24px] bg-white shadow-2xl ring-1 ring-gray-200/80">
        <div className="grid lg:grid-cols-2">
          <AuthWelcomePanel
            description="Reliable incident reporting and restoration tracking for every citizen."
            footer="Secure sign-in for your account"
          />

          <section className="flex flex-col justify-center bg-gradient-to-b from-[#005BAA] to-[#003F7D] px-5 py-6 sm:px-7">
            <div className="mx-auto w-full max-w-[280px]">
              <div className="mb-3 lg:hidden">
                <BrandLogo variant="onDark" size="sm" />
              </div>

              <h1 className={authTitleClass}>Sign in</h1>

              <form
                className="mt-3 space-y-2.5"
                autoComplete="off"
                onSubmit={async (event) => {
                  event.preventDefault();
                  setError("");
                  setIsSubmitting(true);
                  const result = await login(email, password);
                  if (!result.ok) {
                    setError(result.message ?? "Invalid email or password.");
                    setPassword("");
                    setIsSubmitting(false);
                    return;
                  }
                  if (result.mustChangePassword) {
                    setFirstLoginCredentials({ email: email.trim(), currentPassword: password });
                    setFirstLoginOpen(true);
                    setPassword("");
                    setIsSubmitting(false);
                    return;
                  }
                  resetForm();
                  navigate(redirectTo, { replace: true });
                }}
              >
                {error ? (
                  <div className={authAlertErrorClass}>
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="space-y-1">
                  <label htmlFor="login-email" className={authLabelClass}>
                    Email
                  </label>
                  <input
                    id="login-email"
                    name="pg-login-email"
                    type="email"
                    className={authInputClass}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="off"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="login-password" className={authLabelClass}>
                    Password
                  </label>
                  <PasswordField
                    id="login-password"
                    name="pg-login-password"
                    value={password}
                    onChange={setPassword}
                    placeholder="Password"
                    inputClassName={authInputClass}
                    autoComplete="new-password"
                    required
                  />
                  <div className="text-right">
                    <button type="button" onClick={() => setForgotOpen(true)} className={authTextButtonClass}>
                      Forgot password?
                    </button>
                  </div>
                </div>

                <div className="flex justify-center pt-0.5">
                  <button type="submit" disabled={isSubmitting} className={authPrimaryButtonClass}>
                    {isSubmitting ? "Signing in..." : "Sign In"}
                  </button>
                </div>

                <p className={`text-center ${authFooterTextClass}`}>
                  Need an account?{" "}
                  <Link to="/register" className={authActionLinkClass}>
                    Sign up
                  </Link>
                </p>
              </form>
            </div>
          </section>
        </div>
      </div>

      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} defaultEmail={email} />

      {firstLoginCredentials ? (
        <FirstLoginDialog
          open={firstLoginOpen}
          onOpenChange={(open) => {
            setFirstLoginOpen(open);
            if (!open) clearFirstLoginFlow();
          }}
          email={firstLoginCredentials.email}
          currentPassword={firstLoginCredentials.currentPassword}
          onSuccess={(user) => {
            establishSession(user);
            clearLoginFields(setEmail, setPassword, setError);
            clearFirstLoginFlow();
            navigate(redirectTo, { replace: true });
          }}
        />
      ) : null}
    </div>
  );
}
