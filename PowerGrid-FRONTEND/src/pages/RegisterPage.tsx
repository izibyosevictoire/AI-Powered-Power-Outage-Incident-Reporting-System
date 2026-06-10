import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AlertCircle } from "lucide-react";
import { AuthWelcomePanel } from "../components/auth/AuthWelcomePanel";
import {
  authAlertErrorClass,
  authAlertInfoClass,
  authInputClass,
  authLabelClass,
  authActionLinkClass,
  authFooterTextClass,
  authInlineLinkClass,
  authPrimaryButtonClass,
  authTitleClass,
} from "../components/auth/authUi";
import { BrandLogo } from "../components/brand/BrandLogo";
import { PasswordField } from "../components/common/PasswordField";
import { useAuth } from "../hooks/useAuth";

export function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated, register, verifyEmail, resendVerification } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationResent, setVerificationResent] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard");
  }, [isAuthenticated, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-[13px]">
      <div className="w-full max-w-3xl overflow-hidden rounded-[24px] bg-white shadow-2xl ring-1 ring-gray-200/80">
        <div className="grid lg:grid-cols-2">
          <AuthWelcomePanel
            description="Create your account to report and track electricity incidents."
            footer="Fast, secure citizen access"
          />

          <section className="bg-gradient-to-b from-[#005BAA] to-[#003F7D] px-5 py-6 sm:px-7">
            <div className="mx-auto w-full max-w-[280px]">
              <div className="mb-3 lg:hidden">
                <BrandLogo variant="onDark" size="sm" />
              </div>

              <h1 className={authTitleClass}>Create account</h1>

              <form
                className="mt-3 space-y-2.5"
                autoComplete="off"
                onSubmit={async (event) => {
                  event.preventDefault();
                  setError("");
                  setInfo("");
                  if (password.length < 8) {
                    setError("Password must be at least 8 characters.");
                    return;
                  }
                  if (password !== confirmPassword) {
                    setError("Passwords do not match.");
                    return;
                  }
                  setIsSubmitting(true);
                  const result = await register({
                    name: `${firstName.trim()} ${lastName.trim()}`.trim(),
                    email,
                    password,
                    role: "customer",
                    phone,
                  });
                  if (!result.ok) {
                    setError(result.message ?? "Unable to create account.");
                    setIsSubmitting(false);
                    return;
                  }
                  setPendingVerificationEmail(result.email ?? email);
                  setInfo("Check your email for a 6-digit verification code.");
                  setIsSubmitting(false);
                }}
              >
                {error ? (
                  <div className={authAlertErrorClass}>
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}
                {info ? <p className={authAlertInfoClass}>{info}</p> : null}

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label htmlFor="register-first-name" className={authLabelClass}>
                      First name
                    </label>
                    <input
                      id="register-first-name"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      className={authInputClass}
                      placeholder="First"
                      autoComplete="given-name"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="register-last-name" className={authLabelClass}>
                      Last name
                    </label>
                    <input
                      id="register-last-name"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      className={authInputClass}
                      placeholder="Last"
                      autoComplete="family-name"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="register-email" className={authLabelClass}>
                    Email
                  </label>
                  <input
                    id="register-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={authInputClass}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="register-phone" className={authLabelClass}>
                    Phone
                  </label>
                  <input
                    id="register-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className={authInputClass}
                    placeholder="Phone number"
                    autoComplete="tel"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label htmlFor="register-password" className={authLabelClass}>
                      Password
                    </label>
                    <PasswordField
                      id="register-password"
                      value={password}
                      onChange={setPassword}
                      placeholder="Password"
                      inputClassName={authInputClass}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="register-confirm-password" className={authLabelClass}>
                      Repeat
                    </label>
                    <PasswordField
                      id="register-confirm-password"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      placeholder="Repeat"
                      inputClassName={authInputClass}
                      required
                    />
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11px] leading-snug text-blue-100">
                  <input id="register-terms" type="checkbox" className="mt-0.5 h-3 w-3 shrink-0 rounded" required />
                  <label htmlFor="register-terms">
                    I agree to the{" "}
                    <a href="#" className={authInlineLinkClass}>
                      Terms
                    </a>{" "}
                    and{" "}
                    <a href="#" className={authInlineLinkClass}>
                      Privacy
                    </a>
                  </label>
                </div>

                <div className="flex justify-center pt-0.5">
                  <button type="submit" disabled={isSubmitting} className={authPrimaryButtonClass}>
                    {isSubmitting ? "Creating..." : "Sign Up"}
                  </button>
                </div>

                {pendingVerificationEmail ? (
                  <div className="space-y-2 rounded-lg border border-[#005BAA]/35 bg-[#005BAA]/15 p-3">
                    <p className="text-xs text-blue-100">
                      Verify <span className="font-semibold text-white">{pendingVerificationEmail}</span>
                    </p>
                    <input
                      value={verificationCode}
                      onChange={(event) => setVerificationCode(event.target.value)}
                      className={authInputClass}
                      placeholder="6-digit code"
                      maxLength={6}
                      inputMode="numeric"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          setError("");
                          setInfo("");
                          const result = await verifyEmail(pendingVerificationEmail, verificationCode.trim());
                          if (!result.ok) {
                            setError(result.message ?? "Unable to verify email.");
                            return;
                          }
                          navigate("/login");
                        }}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#005BAA]"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        disabled={verificationResent}
                        onClick={async () => {
                          setError("");
                          const result = await resendVerification(pendingVerificationEmail);
                          if (!result.ok) {
                            setError(result.message ?? "Unable to resend code.");
                            return;
                          }
                          setVerificationResent(true);
                          setInfo("Code resent once.");
                        }}
                        className="rounded-lg border border-gray-200/60 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {verificationResent ? "Resent" : "Resend once"}
                      </button>
                    </div>
                  </div>
                ) : null}

                <p className={`text-center ${authFooterTextClass}`}>
                  Have an account?{" "}
                  <Link to="/login" className={authActionLinkClass}>
                    Sign in
                  </Link>
                </p>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
