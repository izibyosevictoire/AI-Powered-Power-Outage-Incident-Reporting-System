import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AlertCircle, Zap } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export function LoginPage() {
  const navigate = useNavigate();
  const { login, verifyLoginOtp, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpRequired, setOtpRequired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (isAuthenticated) navigate("/dashboard");
  }, [isAuthenticated, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-[30px] bg-white shadow-2xl">
        <div className="relative grid min-h-[500px] lg:grid-cols-[1fr_1fr]">
          <section className="relative hidden overflow-hidden bg-gradient-to-b from-[#eaf3fc] via-[#f8fbff] to-[#dbeafe] p-7 lg:block">
            <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-white/50 blur-xl" />
            <div className="absolute -bottom-16 left-8 h-44 w-44 rounded-full bg-blue-200/70 blur-xl" />
            <div className="relative z-10">
              <p className="text-sm font-semibold tracking-[0.2em] text-[#005BAA]">WELCOME</p>
              <h2 className="mt-4 text-4xl font-bold text-[#003F7D]">PowerGrid</h2>
              <p className="mt-2 max-w-[15rem] text-sm leading-6 text-[#003F7D]/80">
                Reliable outage reporting and restoration tracking for every citizen.
              </p>
            </div>
            <div className="absolute bottom-7 left-7 right-7 rounded-2xl bg-white/70 p-3.5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#005BAA]" />
                <p className="text-xs font-medium text-[#003F7D]">Trusted utility platform</p>
              </div>
            </div>
          </section>

          <section className="relative bg-gradient-to-b from-[#005BAA] to-[#003F7D] px-5 py-7 text-white sm:px-7 lg:pl-8">
            <h1 className="text-2xl font-bold">Hello!</h1>
            <p className="mt-2 text-sm text-blue-100">Welcome back, sign in to continue.</p>

            <form
              className="space-y-3"
              onSubmit={async (event) => {
                event.preventDefault();
                setError("");
                setIsSubmitting(true);
                if (!otpRequired) {
                  const result = await login(email, password);
                  if (!result.ok) {
                    setError(result.message ?? "Invalid email or password.");
                    setFailedAttempts((value) => value + 1);
                    setIsSubmitting(false);
                    return;
                  }
                  setOtpRequired(true);
                  setInfo(result.message ?? "OTP sent to your email.");
                  setIsSubmitting(false);
                  return;
                }
                const otpResult = await verifyLoginOtp(email, otp.trim());
                if (!otpResult.ok) {
                  setError(otpResult.message ?? "Invalid OTP.");
                  setFailedAttempts((value) => value + 1);
                  setIsSubmitting(false);
                  return;
                }
                setFailedAttempts(0);
                navigate("/dashboard");
              }}
            >
              {error ? (
                <div className="flex items-center gap-2 rounded-lg border border-red-300/50 bg-red-500/10 px-3 py-2 text-sm text-red-100">
                  <AlertCircle className="h-4 w-4" /> {error}
                </div>
              ) : null}
              {info ? <p className="rounded-lg border border-blue-300/50 bg-blue-500/10 px-3 py-2 text-sm text-blue-100">{info}</p> : null}

              <div className="space-y-2">
                <label className="text-sm text-blue-50">Email Address</label>
                <input
                  type="email"
                  className="h-11 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  readOnly={otpRequired}
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm text-blue-50">{otpRequired ? "One-Time Password" : "Password"}</label>
                  <Link to="/forgot-password" className="text-xs text-blue-100 underline-offset-2 hover:underline">
                    Forgot password?
                  </Link>
                </div>
                {otpRequired ? (
                  <input
                    className="h-11 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value)}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    required
                  />
                ) : (
                  <input
                    type="password"
                    className="h-11 w-full rounded-full border border-blue-200/60 bg-transparent px-4 text-sm text-white placeholder:text-blue-100/70 focus:outline-none focus:ring-2 focus:ring-blue-100/40"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="xxxxxxxx"
                    required
                  />
                )}
              </div>

              {failedAttempts > 0 ? (
                <p className="text-xs text-amber-100">Failed attempts in this session: {failedAttempts}</p>
              ) : null}

              <button
                disabled={isSubmitting}
                className="mt-2 h-11 w-full rounded-full bg-white text-sm font-semibold text-[#005BAA] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Processing..." : otpRequired ? "Verify OTP & Sign In" : "Send OTP"}
              </button>

              {otpRequired ? (
                <button
                  type="button"
                  onClick={async () => {
                    const resend = await login(email, password);
                    if (!resend.ok) {
                      setError(resend.message ?? "Unable to resend OTP.");
                      return;
                    }
                    setInfo(resend.message ?? "OTP resent to your email.");
                  }}
                  className="w-full rounded-full border border-blue-200/60 px-4 py-2 text-xs font-semibold text-blue-50"
                >
                  Resend OTP
                </button>
              ) : null}

              <p className="text-center text-sm text-blue-100">
                Need an account?{" "}
                <Link to="/register" className="font-semibold text-white underline-offset-2 hover:underline">
                  Sign Up
                </Link>
              </p>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
