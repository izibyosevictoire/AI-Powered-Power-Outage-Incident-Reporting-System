import { useState } from "react";
import { Link } from "react-router";
import { AlertCircle } from "lucide-react";
import { requestForgotPasswordApi, resetForgotPasswordApi } from "../lib/authApi";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-600 to-blue-800 p-4 sm:p-6">
      <section className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900">Reset Password</h1>
        <p className="mt-2 text-sm text-gray-600">
          Enter your account email to receive a reset code, then set a new password.
        </p>

        {error ? (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4" /> {error}
          </div>
        ) : null}
        {message ? <div className="mt-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div> : null}

        <form
          className="mt-5 space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
            setMessage("");
            setIsSubmitting(true);

            if (!codeSent) {
              try {
                const response = await requestForgotPasswordApi(email);
                setCodeSent(true);
                setMessage(response.message);
              } catch (apiError) {
                setError(apiError instanceof Error ? apiError.message : "Unable to request reset code.");
              } finally {
                setIsSubmitting(false);
              }
              return;
            }

            try {
              const response = await resetForgotPasswordApi({
                email,
                code: code.trim(),
                newPassword,
                confirmPassword,
              });
              setMessage(response.message + " You can now sign in with your new password.");
            } catch (apiError) {
              setError(apiError instanceof Error ? apiError.message : "Unable to reset password.");
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              readOnly={codeSent}
              className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              placeholder="name@company.com"
            />
          </div>

          {codeSent ? (
            <>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Reset Code</label>
                <input
                  required
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                  placeholder="At least 8 characters"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                  placeholder="Repeat new password"
                />
              </div>
            </>
          ) : null}

          <button
            disabled={isSubmitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Please wait..." : codeSent ? "Reset Password" : "Send Reset Code"}
          </button>

          {codeSent ? (
            <button
              type="button"
              onClick={async () => {
                setError("");
                setMessage("");
                try {
                  const response = await requestForgotPasswordApi(email);
                  setMessage(response.message);
                } catch (apiError) {
                  setError(apiError instanceof Error ? apiError.message : "Unable to resend reset code.");
                }
              }}
              className="w-full rounded-lg border border-blue-600 px-4 py-2.5 text-sm font-semibold text-blue-600"
            >
              Resend Code
            </button>
          ) : null}
        </form>

        <p className="mt-4 text-center text-sm text-gray-600">
          Remembered your password?{" "}
          <Link to="/login" className="font-medium text-blue-600">
            Back to login
          </Link>
        </p>
      </section>
    </div>
  );
}
