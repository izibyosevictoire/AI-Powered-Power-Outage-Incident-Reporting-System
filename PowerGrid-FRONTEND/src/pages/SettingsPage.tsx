import { useEffect, useMemo, useState } from "react";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { SettingsToggleRow } from "../components/settings/SettingsToggleRow";
import { settingsBtnPrimary, settingsBtnSecondary, settingsInputClass, settingsTabClass } from "../components/settings/settingsUi";
import { useAuth } from "../hooks/useAuth";
import { usePagination } from "../hooks/usePagination";
import { downloadBrandedPdf } from "../lib/pdfExport";
import {
  notificationOptionsForRole,
  settingsTabsForRole,
  systemOptionsForRole,
  type SettingsTab,
} from "../lib/settingsPageConfig";
import {
  getSettingsApi,
  getSettingsAuditApi,
  updateSettingsPasswordApi,
  updateSettingsPreferencesApi,
  updateSettingsProfileApi,
  type SettingsPayload,
} from "../lib/settingsApi";
import type { UserRole } from "../types/app";

function isNotificationKey(key: string): key is keyof SettingsPayload["notifications"] {
  return (
    key === "notifyAssignments" ||
    key === "notifyStatusUpdates" ||
    key === "notifyTeamMentions" ||
    key === "notifyDailySummary" ||
    key === "notifyCriticalSms"
  );
}

export function SettingsPage() {
  const { user, updateSessionProfile } = useAuth();
  const role: UserRole = user?.role ?? "customer";
  const tabs = useMemo(() => settingsTabsForRole(role), [role]);
  const notificationOptions = useMemo(() => notificationOptionsForRole(role), [role]);
  const systemOptions = useMemo(() => systemOptionsForRole(role), [role]);

  const [tab, setTab] = useState<SettingsTab>("profile");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [profile, setProfile] = useState({ fullName: "", email: "", phone: "", department: "", region: "", address: "" });
  const [notifications, setNotifications] = useState<SettingsPayload["notifications"]>({
    notifyAssignments: true,
    notifyStatusUpdates: true,
    notifyTeamMentions: true,
    notifyDailySummary: true,
    notifyCriticalSms: false,
  });
  const [systemPreferences, setSystemPreferences] = useState<SettingsPayload["system"]>({
    autoSaveDrafts: true,
    offlineMode: false,
    aiClassification: true,
    predictiveAnalytics: true,
    smartRecommendations: true,
  });
  const [auditRows, setAuditRows] = useState<{ id: string; timestamp: string; action: string }[]>([]);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const auditPagination = usePagination(auditRows, 8);

  const isCustomer = role === "customer";

  const isTechnician = role === "technician";

  useEffect(() => {
    if (!tabs.includes(tab)) setTab(tabs[0] ?? "profile");
  }, [tab, tabs]);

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

  async function savePreference(key: string, value: boolean) {
    const payload = {
      ...notifications,
      ...systemPreferences,
      [key]: value,
    };
    const settings = await updateSettingsPreferencesApi(payload);
    setNotifications(settings.notifications);
    setSystemPreferences(settings.system);
    setAuditRows(settings.audit ?? auditRows);
    setMessage("Preference saved.");
    setError("");
  }

  async function handleSaveProfile() {
    try {
      setSavingProfile(true);
      setError("");
      const settings = await updateSettingsProfileApi({
        fullName: profile.fullName,
        phone: profile.phone,
        department: isCustomer || isTechnician ? "" : profile.department,
        region: profile.region,
        address: isCustomer || isTechnician ? "" : profile.address,
      });
      setProfile(settings.profile);
      setAuditRows(settings.audit ?? auditRows);
      updateSessionProfile({
        name: settings.profile.fullName,
        phone: settings.profile.phone,
        department: settings.profile.department,
      });
      setMessage("Profile updated successfully.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleUpdatePassword() {
    try {
      setSavingPassword(true);
      setError("");
      const response = await updateSettingsPasswordApi(passwordForm);
      setMessage(response.message);
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      const audit = await getSettingsAuditApi();
      setAuditRows(audit);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update password.");
    } finally {
      setSavingPassword(false);
    }
  }

  function readToggleValue(key: string) {
    if (isNotificationKey(key)) return notifications[key];
    return systemPreferences[key as keyof SettingsPayload["system"]];
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <PageHeader
        title="Settings"
        subtitle={
          isCustomer
            ? "Update your profile, notifications, password, and view or export your audit log."
            : "Manage your account, alerts, security, and audit trail."
        }
      />

      {loading ? <p className="text-xs text-gray-600">Loading your settings…</p> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>
      ) : null}
      {message ? (
        <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-[#003F7D]">{message}</p>
      ) : null}

      <div className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
        {tabs.map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)} className={settingsTabClass(tab === item)}>
            {item.charAt(0).toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>

      {tab === "profile" ? (
        <SurfaceCard title="Profile" bodyClassName="p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[11px] font-medium text-gray-600">Full name</span>
              <input
                className={settingsInputClass}
                value={profile.fullName}
                onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[11px] font-medium text-gray-600">Email</span>
              <input className={`${settingsInputClass} bg-gray-50 text-gray-500`} value={profile.email} disabled />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-gray-600">Phone</span>
              <input
                className={settingsInputClass}
                value={profile.phone}
                onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value }))}
                placeholder="+250 …"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-gray-600">
                {isCustomer ? "District / area" : isTechnician ? "Work address" : "Region"}
              </span>
              <input
                className={settingsInputClass}
                value={profile.region}
                onChange={(event) => setProfile((current) => ({ ...current, region: event.target.value }))}
                placeholder={isTechnician ? "e.g. Nyagatare" : undefined}
              />
              {isTechnician ? (
                <span className="mt-1 block text-[10px] text-gray-500">
                  Used for AI dispatch. Update this when you move to a new work area.
                </span>
              ) : null}
            </label>
            {!isCustomer && !isTechnician ? (
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-gray-600">Department</span>
                <input
                  className={settingsInputClass}
                  value={profile.department}
                  onChange={(event) => setProfile((current) => ({ ...current, department: event.target.value }))}
                />
              </label>
            ) : null}
            <div className="sm:col-span-2">
              <button type="button" className={settingsBtnPrimary} disabled={savingProfile} onClick={() => void handleSaveProfile()}>
                {savingProfile ? "Saving…" : "Save profile"}
              </button>
            </div>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "notifications" ? (
        <SurfaceCard title="Notifications" subtitle="Changes save after you confirm each toggle." bodyClassName="p-4">
          <div className="space-y-2">
            {notificationOptions.map((option) => (
              <SettingsToggleRow
                key={option.key}
                label={option.label}
                description={option.description}
                checked={readToggleValue(option.key)}
                onConfirmChange={(next) => savePreference(option.key, next)}
              />
            ))}
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "security" ? (
        <SurfaceCard title="Password" bodyClassName="p-4">
          <div className="max-w-md space-y-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-gray-600">Current password</span>
              <input
                type="password"
                className={settingsInputClass}
                value={passwordForm.currentPassword}
                onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-gray-600">New password</span>
              <input
                type="password"
                className={settingsInputClass}
                value={passwordForm.newPassword}
                onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-gray-600">Confirm new password</span>
              <input
                type="password"
                className={settingsInputClass}
                value={passwordForm.confirmPassword}
                onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
              />
            </label>
            <button
              type="button"
              className={settingsBtnPrimary}
              disabled={savingPassword}
              onClick={() => void handleUpdatePassword()}
            >
              {savingPassword ? "Updating…" : "Update password"}
            </button>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "audit" ? (
        <SurfaceCard
          title="Audit log"
          subtitle={
            isCustomer
              ? "See how your account is used: profile, notification, and password changes. Refresh the list or download a PDF audit report."
              : "Track settings and security changes on your account. Export a PDF for compliance or review."
          }
          bodyClassName="p-4"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={settingsBtnSecondary}
                onClick={async () => {
                  try {
                    const rows = await getSettingsAuditApi();
                    setAuditRows(rows);
                    setError("");
                    setMessage("Audit log refreshed.");
                  } catch (loadError) {
                    setError(loadError instanceof Error ? loadError.message : "Unable to load audit log.");
                  }
                }}
              >
                Refresh log
              </button>
              <button
                type="button"
                className={settingsBtnSecondary}
                onClick={() => {
                  const lines = auditRows.length
                    ? auditRows.map((row) => `${row.timestamp} | ${row.id} | ${row.action}`)
                    : ["No audit entries recorded yet."];
                  void downloadBrandedPdf("powergrid-audit-log.pdf", "PowerGrid Audit Log", lines, {
                    reportSubtitle: isCustomer
                      ? "Customer account audit — settings and security activity"
                      : "Account settings and security audit trail",
                  });
                }}
              >
                Generate PDF audit
              </button>
            </div>
            <div className="space-y-2">
              {auditPagination.paginatedItems.map((row) => (
                <div key={`${row.id}-${row.timestamp}`} className="rounded-lg border border-blue-100 px-3 py-2">
                  <p className="text-[10px] text-gray-500">{row.timestamp}</p>
                  <p className="text-xs font-medium text-gray-900">{row.action}</p>
                </div>
              ))}
              <ListPagination
                compact
                page={auditPagination.page}
                totalPages={auditPagination.totalPages}
                totalItems={auditPagination.totalItems}
                pageSize={auditPagination.pageSize}
                onPageChange={auditPagination.setPage}
              />
              {auditRows.length === 0 ? (
                <p className="text-xs text-gray-500">No audit entries yet. Changes you make in Settings will appear here.</p>
              ) : null}
            </div>
          </div>
        </SurfaceCard>
      ) : null}

      {tab === "system" && systemOptions.length > 0 ? (
        <SurfaceCard title="System preferences" subtitle="Administrator options — confirm each change." bodyClassName="p-4">
          <div className="space-y-2">
            {systemOptions.map((option) => (
              <SettingsToggleRow
                key={option.key}
                label={option.label}
                description={option.description}
                checked={readToggleValue(option.key)}
                onConfirmChange={(next) => savePreference(option.key, next)}
              />
            ))}
          </div>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
