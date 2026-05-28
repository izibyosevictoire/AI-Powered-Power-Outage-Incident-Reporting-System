import { Link } from "react-router";
import { AppFooter } from "../components/layout/AppFooter";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="flex flex-1 items-center justify-center p-4">
        <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-3xl text-red-600">
            !
          </div>
          <h1 className="mt-4 text-4xl font-bold text-gray-900">404</h1>
          <p className="mt-2 text-sm text-gray-600">The page you are looking for does not exist.</p>
          <div className="mt-5 flex justify-center gap-3">
            <Link to="/login" className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700">
              Back to login
            </Link>
            <Link to="/" className="rounded-lg bg-[#005BAA] px-4 py-2.5 text-sm font-semibold text-white">
              Home
            </Link>
          </div>
        </section>
      </div>
      <AppFooter />
    </div>
  );
}
