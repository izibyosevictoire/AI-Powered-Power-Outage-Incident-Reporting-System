import { useState } from "react";
import { Link } from "react-router";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-600 to-blue-800 p-4 sm:p-6">
      <section className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900">Reset Password</h1>
        <p className="mt-2 text-sm text-gray-600">
          Enter your account email to receive password reset instructions.
        </p>

        {submitted ? (
          <div className="mt-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            If an account exists for <span className="font-medium">{email}</span>, reset instructions have been sent.
          </div>
        ) : (
          <form
            className="mt-5 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
                placeholder="name@company.com"
              />
            </div>
            <button className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">
              Send Reset Link
            </button>
          </form>
        )}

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
