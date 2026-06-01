import { useEffect, useState } from "react";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
import { getAccessControlApi } from "../lib/adminApi";

export function AccessControlPage() {
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<{ module: string; key: string; levels: number[] }[]>([]);
  const [users, setUsers] = useState<{ name: string; role: string; region: string; status: string }[]>([]);
  const [selectedRole, setSelectedRole] = useState("Administrator");
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await getAccessControlApi();
        if (!mounted) return;
        setRoles(data.roles);
        setPermissions(data.permissions);
        setUsers(data.users.map((user) => ({ name: user.name, role: user.role, region: user.region, status: user.status })));
        if (data.roles[0]) setSelectedRole(data.roles[0]);
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load access controls.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const usersPagination = usePagination(users, 8);

  return (
    <div className="space-y-6">
      <PageHeader title="User & Access Management" subtitle="Role-based permissions, regional controls, and user governance." />
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      {info ? <p className="text-sm font-medium text-blue-700">{info}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1.9fr]">
        <SurfaceCard title="Roles & Scope">
          <div className="space-y-2">
            {roles.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  role === selectedRole ? "border-blue-300 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-700 hover:bg-gray-50"
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Permission Matrix" subtitle={`Effective permissions for role: ${selectedRole}`}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-3 py-2">Module</th>
                  {roles.map((role) => (
                    <th key={role} className="px-3 py-2">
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
                        <input type="checkbox" checked={Boolean(level)} readOnly className="h-4 w-4" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => setInfo("Permission changes captured locally. Backend policy persistence can be added next.")}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Save Permission Changes
            </button>
            <button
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
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700"
            >
              Export Matrix
            </button>
          </div>
        </SurfaceCard>
      </div>

      <SurfaceCard title="User Activity & Session Oversight">
        <div className="space-y-3">
          {usersPagination.paginatedItems.map((user) => (
            <div key={user.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4">
              <div>
                <p className="font-semibold text-gray-900">{user.name}</p>
                <p className="text-sm text-gray-600">
                  {user.role} · {user.region}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">{user.status}</span>
                <button
                  onClick={() => setInfo(`Viewing audit trail for ${user.name}.`)}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700"
                >
                  View Audit Trail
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
    </div>
  );
}
