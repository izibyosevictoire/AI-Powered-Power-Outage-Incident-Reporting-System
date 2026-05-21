import { useEffect, useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { downloadBrandedPdf } from "../lib/pdfExport";
import { getSettingsApi, getSettingsAuditApi, updateSettingsPasswordApi, updateSettingsPreferencesApi, updateSettingsProfileApi } from "../lib/settingsApi";

type Tab = "profile" | "notifications" | "security" | "audit" | "system";

export function SettingsPage() {
  const [tab, setTab] = useState<Tab>("profile");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [profile, setProfile] = useState({ fullName: "", email: "", phone: "", department: "", region: "" });
  const [notifications, setNotifications] = useState({
    notifyAssignments: true,
    notifyStatusUpdates: true,
    notifyTeamMentions: true,
    notifyDailySummary: true,
    notifyCriticalSms: true,
  });
  const [systemPreferences, setSystemPreferences] = useState({
    autoSaveDrafts: true,
    offlineMode: false,
    aiClassification: true,
    predictiveAnalytics: true,
    smartRecommendations: true,
  });
  const [auditRows, setAuditRows] = useState<{ id: string; timestamp: string; action: string }[]>([]);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const settings = await getSettingsApi();
        if (!mounted) return;
        setProfile(settings.profile);
        setNotifications(settings.notifications);
        setSystemPreferences(settings.system);
        setAuditRows(settings.audit ?? []);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load settings.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your account and system preferences." />
      {loading ? <p className="text-sm text-gray-600">Loading settings...</p> : null}
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      {message ? <p className="text-sm font-medium text-blue-700">{message}</p> : null}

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
            <input
              className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 md:col-span-2"
              value={profile.fullName}
              onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))}
              placeholder="Full name"
            />
            <input className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 md:col-span-2 bg-gray-50" value={profile.email} disabled />
            <input
              className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              value={profile.phone}
              onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))}
              placeholder="Phone"
            />
            <input
              className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              value={profile.department}
              onChange={(event) => setProfile((current) => ({ ...current, department: event.target.value }))}
              placeholder="Department"
            />
            <input
              className="h-10 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 md:col-span-2"
              value={profile.region}
              onChange={(event) => setProfile((current) => ({ ...current, region: event.target.value }))}
              placeholder="Region / location"
            />
            <button
              onClick={async () => {
                try {
                  const settings = await updateSettingsProfileApi({
                    fullName: profile.fullName,
                    phone: profile.phone,
                    department: profile.department,
                    region: profile.region,
                  });
                  setProfile(settings.profile);
                  setAuditRows(settings.audit ?? auditRows);
                  setMessage("Profile settings updated.");
                  setError("");
                } catch (saveError) {
                  setError(saveError instanceof Error ? saveError.message : "Unable to update profile settings.");
                }
              }}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white md:col-span-2"
            >
              Save Profile Settings
            </button>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "notifications" ? (
        <SurfaceCard title="Notification Preferences">
          <div className="space-y-3 text-sm">
            {[
              ["New incident assignments", "notifyAssignments"],
              ["Status updates", "notifyStatusUpdates"],
              ["Team mentions", "notifyTeamMentions"],
              ["Daily summary", "notifyDailySummary"],
              ["Critical incidents by SMS", "notifyCriticalSms"],
            ].map(([label, key]) => (
              <label key={key} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                <span className="text-gray-700">{label}</span>
                <input
                  type="checkbox"
                  checked={notifications[key as keyof typeof notifications]}
                  onChange={(event) =>
                    setNotifications((current) => ({ ...current, [key]: event.target.checked }))
                  }
                />
              </label>
            ))}
            <button
              onClick={async () => {
                try {
                  const settings = await updateSettingsPreferencesApi({
                    ...notifications,
                    ...systemPreferences,
                  });
                  setNotifications(settings.notifications);
                  setSystemPreferences(settings.system);
                  setAuditRows(settings.audit ?? auditRows);
                  setMessage("Notification preferences saved.");
                  setError("");
                } catch (saveError) {
                  setError(saveError instanceof Error ? saveError.message : "Unable to save notification preferences.");
                }
              }}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Save Notification Preferences
            </button>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "security" ? (
        <SurfaceCard title="Security Settings">
          <div className="max-w-md space-y-3">
            <input
              type="password"
              className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              placeholder="Current password"
              value={passwordForm.currentPassword}
              onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))}
            />
            <input
              type="password"
              className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              placeholder="New password"
              value={passwordForm.newPassword}
              onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
            />
            <input
              type="password"
              className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              placeholder="Confirm new password"
              value={passwordForm.confirmPassword}
              onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
            />
            <button
              onClick={async () => {
                try {
                  const response = await updateSettingsPasswordApi(passwordForm);
                  setMessage(response.message);
                  setError("");
                  setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
                  const audit = await getSettingsAuditApi();
                  setAuditRows(audit);
                } catch (saveError) {
                  setError(saveError instanceof Error ? saveError.message : "Unable to update password.");
                }
              }}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Update Password
            </button>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "audit" ? (
        <SurfaceCard title="Audit & Compliance">
          <div className="space-y-3 text-sm text-gray-700">
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  try {
                    const rows = await getSettingsAuditApi();
                    setAuditRows(rows);
                    setError("");
                  } catch (loadError) {
                    setError(loadError instanceof Error ? loadError.message : "Unable to load audit log.");
                  }
                }}
                className="rounded-lg border border-gray-300 px-3 py-2"
              >
                Refresh Logs
              </button>
              <button
                onClick={() => {
                  const lines = auditRows.length
                    ? auditRows.map((row) => `${row.timestamp} | ${row.id} | ${row.action}`)
                    : ["No audit logs available."];
                  void downloadBrandedPdf("settings-audit-log.pdf", "Settings Audit Log", lines, {
                    reportSubtitle: "System configuration and security audit trail",
                  });
                }}
                className="rounded-lg border border-gray-300 px-3 py-2"
              >
                Download Logs (PDF)
              </button>
            </div>
            <div className="space-y-2">
              {auditRows.map((row) => (
                <div key={`${row.id}-${row.timestamp}`} className="rounded-lg border border-gray-200 p-3">
                  <p className="text-xs text-gray-500">{row.timestamp}</p>
                  <p className="text-sm font-medium text-gray-900">{row.id}</p>
                  <p className="text-sm text-gray-700">{row.action}</p>
                </div>
              ))}
              {auditRows.length === 0 ? <p className="text-sm text-gray-500">No audit logs yet.</p> : null}
            </div>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "system" ? (
        <SurfaceCard title="System Preferences">
          <div className="space-y-3 text-sm">
            {[
              ["Auto-save drafts", "autoSaveDrafts"],
              ["Offline mode", "offlineMode"],
              ["AI incident classification", "aiClassification"],
              ["Predictive analytics", "predictiveAnalytics"],
              ["Smart recommendations", "smartRecommendations"],
            ].map(([label, key]) => (
              <label key={key} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2">
                <span className="text-gray-700">{label}</span>
                <input
                  type="checkbox"
                  checked={systemPreferences[key as keyof typeof systemPreferences]}
                  onChange={(event) =>
                    setSystemPreferences((current) => ({ ...current, [key]: event.target.checked }))
                  }
                />
              </label>
            ))}
            <button
              onClick={async () => {
                try {
                  const settings = await updateSettingsPreferencesApi({
                    ...notifications,
                    ...systemPreferences,
                  });
                  setNotifications(settings.notifications);
                  setSystemPreferences(settings.system);
                  setAuditRows(settings.audit ?? auditRows);
                  setMessage("System preferences saved.");
                  setError("");
                } catch (saveError) {
                  setError(saveError instanceof Error ? saveError.message : "Unable to save system preferences.");
                }
              }}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Save System Preferences
            </button>
          </div>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
