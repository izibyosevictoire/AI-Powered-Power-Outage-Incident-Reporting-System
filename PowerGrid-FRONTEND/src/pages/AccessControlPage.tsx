import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../app/components/ui/alert-dialog";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import { useAuth } from "../hooks/useAuth";
import { getAccessControlApi, updateAccessControlPermissionApi } from "../lib/adminApi";

type PermissionRow = { module: string; key: string; levels: number[] };

type PendingToggle = {
  permissionKey: string;
  module: string;
  role: string;
  roleIndex: number;
  nextEnabled: boolean;
};

export function AccessControlPage() {
  const navigate = useNavigate();
  const { refreshPermissions } = useAuth();
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<PermissionRow[]>([]);
  const [users, setUsers] = useState<{ name: string; role: string; region: string; status: string; email?: string }[]>([]);
  const [selectedRole, setSelectedRole] = useState("Administrator");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<PendingToggle | null>(null);

  const loadAccessControl = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await getAccessControlApi();
      setRoles(data.roles);
      setPermissions(data.permissions);
      setUsers(
        data.users.map((user) => ({
          name: user.name,
          role: user.role,
          region: user.region,
          status: user.status,
          email: user.email,
        })),
      );
      if (data.roles[0] && !silent) setSelectedRole(data.roles[0]);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load access controls.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccessControl();
    const timer = window.setInterval(() => void loadAccessControl(true), 5000);
    return () => window.clearInterval(timer);
  }, [loadAccessControl]);

  const usersPagination = usePagination(users, 8);

  async function confirmPermissionChange() {
    if (!pendingToggle) return;
    setSaving(true);
    setError("");
    try {
      const result = await updateAccessControlPermissionApi({
        permissionKey: pendingToggle.permissionKey,
        role: pendingToggle.role,
        enabled: pendingToggle.nextEnabled,
      });
      setPermissions(result.permissions);
      setInfo(result.message);
      setPendingToggle(null);
      await refreshPermissions();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update permission.");
      setPendingToggle(null);
    } finally {
      setSaving(false);
    }
  }

  function requestToggle(row: PermissionRow, roleIndex: number) {
    const role = roles[roleIndex];
    if (!role) return;
    const currentlyEnabled = Boolean(row.levels[roleIndex]);
    setPendingToggle({
      permissionKey: row.key,
      module: row.module,
      role,
      roleIndex,
      nextEnabled: !currentlyEnabled,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader title="User & Access Management" subtitle="Role-based permissions stored in the database and enforced by policy." />
      {error ? <p className="rounded-lg border border-gray-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {info ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{info}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1.9fr]">
        <SurfaceCard title="Roles & Scope">
          <div className="space-y-2">
            {roles.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  role === selectedRole ? "border-gray-300 bg-[#EAF3FC] text-gray-900" : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Permission Matrix" subtitle={`Click a checkbox to change access | highlighting ${selectedRole}`}>
          {loading ? <p className="text-sm text-gray-500">Loading permissions...</p> : null}
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-3 py-2">Module</th>
                  {roles.map((role) => (
                    <th key={role} className={`px-3 py-2 ${role === selectedRole ? "text-[#005BAA]" : ""}`}>
                      {role}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {permissions.map((row) => (
                  <tr key={row.key} className="border-b border-gray-100">
                    <td className="px-3 py-2 font-medium text-gray-800">{row.module}</td>
                    {row.levels.map((level, index) => (
                      <td key={`${row.key}-${roles[index]}`} className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={Boolean(level)}
                          disabled={saving}
                          onChange={() => requestToggle(row, index)}
                          className="h-4 w-4 cursor-pointer disabled:opacity-50"
                          aria-label={`${row.module} for ${roles[index]}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([JSON.stringify({ roles, permissions }, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "permission-matrix.json";
                a.click();
                URL.revokeObjectURL(url);
                setInfo("Permission matrix exported.");
              }}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Export matrix
            </button>
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="User Activity & Session Oversight">
        <div className="space-y-3">
          {usersPagination.paginatedItems.map((user) => (
            <div key={user.email ?? user.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4">
              <div>
                <p className="font-semibold text-gray-900">{user.name}</p>
                <p className="text-sm text-gray-600">
                  {user.role} | {user.region === "N/A" ? " - " : user.region}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#EAF3FC] px-2 py-1 text-xs font-medium text-gray-900">{user.status}</span>
                <button
                  type="button"
                  onClick={() => navigate(`/security-audit?user=${encodeURIComponent(user.email ?? user.name)}`)}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  View audit trail
                </button>
              </div>
            </div>
          ))}
          <ListPagination
            page={usersPagination.page}
            totalPages={usersPagination.totalPages}
            totalItems={usersPagination.totalItems}
            pageSize={usersPagination.pageSize}
            onPageChange={usersPagination.setPage}
            className="mt-4"
          />
        </div>
      </SurfaceCard>

      <AlertDialog open={Boolean(pendingToggle)} onOpenChange={(open) => !open && !saving && setPendingToggle(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change permission?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingToggle ? (
                <>
                  {pendingToggle.nextEnabled ? "Grant" : "Revoke"} <span className="font-semibold text-gray-900">{pendingToggle.module}</span> for{" "}
                  <span className="font-semibold text-gray-900">{pendingToggle.role}</span>? This updates live access policy for all users with that
                  role.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving || !pendingToggle}
              onClick={(event) => {
                event.preventDefault();
                void confirmPermissionChange();
              }}
            >
              {saving ? "Saving..." : "Confirm change"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
