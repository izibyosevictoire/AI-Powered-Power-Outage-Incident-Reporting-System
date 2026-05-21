import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AlertCircle, Zap } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import type { UserRole } from "../types/app";

export function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated, register, verifyEmail, resendVerification } = useAuth();
  const [role, setRole] = useState("customer");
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

  const strength = password.length >= 12 ? "Strong" : password.length >= 8 ? "Medium" : "Weak";
  const strengthColor =
    strength === "Strong" ? "bg-blue-300" : strength === "Medium" ? "bg-blue-500" : "bg-orange-400";

  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard");
  }, [isAuthenticated, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
        <div className="relative grid min-h-[540px] lg:grid-cols-[1fr_1fr]">
          <section className="relative hidden overflow-hidden bg-gradient-to-b from-[#eaf3fc] via-[#f8fbff] to-[#dbeafe] p-7 lg:block">
            <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-white/50 blur-xl" />
            <div className="absolute -bottom-16 left-8 h-44 w-44 rounded-full bg-blue-200/70 blur-xl" />
            <div className="relative z-10">
              <p className="text-sm font-semibold tracking-[0.2em] text-[#005BAA]">WELCOME</p>
              <h2 className="mt-4 text-4xl font-bold text-[#003F7D]">PowerGrid</h2>
              <p className="mt-2 max-w-[15rem] text-sm leading-6 text-[#003F7D]/80">
                Create your account to report and track electricity outages with ease.
              </p>
            </div>
            <div className="absolute bottom-7 left-7 right-7 rounded-2xl bg-white/70 p-3.5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#005BAA]" />
                <p className="text-xs font-medium text-[#003F7D]">Fast, secure citizen access</p>
              </div>
            </div>
          </section>

          <section className="relative bg-gradient-to-b from-[#005BAA] to-[#003F7D] px-5 py-7 text-white sm:px-7 lg:pl-8">
            <h1 className="text-2xl font-bold">Hello!</h1>
            <p className="mt-2 text-sm text-blue-100">We are glad to see you :)</p>

            <form
              className="space-y-3"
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
                  role: role as UserRole,
                  phone,
                });
                if (!result.ok) {
                  setError(result.message ?? "Unable to create account.");
                  setIsSubmitting(false);
                  return;
                }
                setPendingVerificationEmail(result.email ?? email);
                setInfo("Account created. Check your email for a 6-digit verification code.");
                setIsSubmitting(false);
              }}
            >
              {error ? (
                <p className="rounded-lg border border-red-300/50 bg-red-500/10 px-3 py-2 text-sm text-red-100">
                  <span className="inline-flex items-center gap-2"><AlertCircle className="h-4 w-4" />{error}</span>
                </p>
              ) : null}
              {info ? <p className="rounded-lg border border-blue-300/40 bg-blue-500/10 px-3 py-2 text-sm text-blue-100">{info}</p> : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm text-blue-50">Name</label>
                  <input value={firstName} onChange={(event) => setFirstName(event.target.value)} className="h-11 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40" placeholder="First name" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-blue-50">Email Address</label>
                  <input value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40" placeholder="Email address" type="email" required />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm text-blue-50">Password</label>
                  <input value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40" placeholder="xxxxxxx" type="password" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-blue-50">Repeat Password</label>
                  <input value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="h-11 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40" placeholder="xxxxxxx" type="password" required />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <input value={lastName} onChange={(event) => setLastName(event.target.value)} className="h-11 rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40" placeholder="Last name" required />
                <input value={phone} onChange={(event) => setPhone(event.target.value)} className="h-11 rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40" placeholder="Phone number" required />
              </div>

              <div className="grid gap-4 sm:grid-cols-1">
                <select value={role} onChange={(event) => setRole(event.target.value)} className="h-11 rounded-full border border-blue-200/60 bg-transparent px-4 text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-100/40">
                  <option className="text-gray-900" value="customer">Customer</option>
                  <option className="text-gray-900" value="staff">Technician</option>
                  <option className="text-gray-900" value="supervisor">Supervisor</option>
                  <option className="text-gray-900" value="administrator">Admin</option>
                </select>
              </div>

              <div className="flex items-start gap-2 text-sm text-blue-100">
                <input type="checkbox" className="mt-1" required />
                <span>I agree <a className="underline underline-offset-2" href="#">Terms of Service</a> and <a className="underline underline-offset-2" href="#">Privacy Policy</a></span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-blue-950/30">
                  <div className={`h-full ${strengthColor}`} style={{ width: strength === "Strong" ? "100%" : strength === "Medium" ? "66%" : "33%" }} />
                </div>
                <span className="text-xs text-blue-100">{strength}</span>
              </div>

              <button
                disabled={isSubmitting}
                className="mt-1 h-11 w-full rounded-full bg-white text-sm font-semibold text-[#005BAA] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Creating Account..." : "Sign Up"}
              </button>

              {pendingVerificationEmail ? (
                <div className="space-y-2 rounded-lg border border-blue-300/40 bg-blue-500/10 p-3">
                  <p className="text-sm text-blue-100">
                    Verify <span className="font-semibold text-white">{pendingVerificationEmail}</span> to activate login.
                  </p>
                  <input
                    value={verificationCode}
                    onChange={(event) => setVerificationCode(event.target.value)}
                    className="h-10 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40"
                    placeholder="Enter 6-digit code"
                    maxLength={6}
                  />
                  <div className="flex gap-2">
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
                        setInfo(result.message ?? "Email verified. You can now sign in.");
                        navigate("/login");
                      }}
                      className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#005BAA]"
                    >
                      Verify Email
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        setError("");
                        const result = await resendVerification(pendingVerificationEmail);
                        if (!result.ok) {
                          setError(result.message ?? "Unable to resend verification code.");
                          return;
                        }
                        setInfo(result.message ?? "Verification code sent.");
                      }}
                      className="rounded-full border border-blue-200/60 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Resend Code
                    </button>
                  </div>
                </div>
              ) : null}

              <p className="text-center text-sm text-blue-100">
                Already registered?{" "}
                <Link to="/login" className="font-semibold text-white underline-offset-2 hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
