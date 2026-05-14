import { useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";

type Tab = "profile" | "notifications" | "security" | "audit" | "system";

export function SettingsPage() {
  const [tab, setTab] = useState<Tab>("profile");

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your account and system preferences." />

      <div className="flex flex-wrap gap-2 rounded-lg bg-gray-100 p-1">
        {(["profile", "notifications", "security", "audit", "system"] as const).map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            className={`rounded-md px-3 py-2 text-sm font-medium capitalize ${tab === item ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"}`}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "profile" ? (
        <SurfaceCard title="Profile Information">
          <div className="grid gap-4 md:grid-cols-2">
            <input className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" defaultValue="John" />
            <input className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" defaultValue="Doe" />
            <input className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 md:col-span-2" defaultValue="john.doe@powergrid.rw" />
            <input className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" defaultValue="+250788123456" />
            <input className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700" defaultValue="Operations" />
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "notifications" ? (
        <SurfaceCard title="Notification Preferences">
          <div className="space-y-3 text-sm">
            {["New incident assignments", "Status updates", "Team mentions", "Daily summary", "Critical incidents by SMS"].map((item) => (
              <label key={item} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                <span className="text-gray-700">{item}</span>
                <input type="checkbox" defaultChecked />
              </label>
            ))}
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "security" ? (
        <SurfaceCard title="Security Settings">
          <div className="max-w-md space-y-3">
            <input type="password" className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700" placeholder="Current password" />
            <input type="password" className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700" placeholder="New password" />
            <input type="password" className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700" placeholder="Confirm new password" />
            <button className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Update Password</button>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "audit" ? (
        <SurfaceCard title="Audit & Compliance">
          <div className="space-y-2 text-sm text-gray-700">
            <p>View and export account activity logs.</p>
            <p>Enable compliance checks and retention policies.</p>
            <div className="flex gap-2">
              <button className="rounded-lg border border-gray-300 px-3 py-2">View Logs</button>
              <button className="rounded-lg border border-gray-300 px-3 py-2">Download Logs</button>
            </div>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "system" ? (
        <SurfaceCard title="System Preferences">
          <div className="space-y-3 text-sm">
            {["Auto-save drafts", "Offline mode", "AI incident classification", "Predictive analytics", "Smart recommendations"].map((item) => (
              <label key={item} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                <span className="text-gray-700">{item}</span>
                <input type="checkbox" defaultChecked />
              </label>
            ))}
          </div>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
