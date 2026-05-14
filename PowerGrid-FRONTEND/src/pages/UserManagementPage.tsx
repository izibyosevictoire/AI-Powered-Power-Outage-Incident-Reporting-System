import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { getUsersApi } from "../lib/adminApi";

export function UserManagementPage() {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<{ id: string; name: string; email: string; role: string; status: string; department: string }[]>([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const rows = await getUsersApi();
        if (mounted) {
          setUsers(rows);
          setError("");
        }
      } catch (loadError) {
        if (mounted) setError(loadError instanceof Error ? loadError.message : "Unable to load users.");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const rows = users.filter((user) => user.name.toLowerCase().includes(search.toLowerCase()) || user.email.toLowerCase().includes(search.toLowerCase()));
  const roleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const user of users) counts.set(user.role, (counts.get(user.role) ?? 0) + 1);
    return Array.from(counts.entries());
  }, [users]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Manage users, roles, and access permissions."
        actions={<button onClick={() => setInfo("Use the registration page to create new accounts.")} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Add User</button>}
      />
      {info ? <p className="text-sm font-medium text-blue-700">{info}</p> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_3fr]">
        <SurfaceCard title="Roles">
          <div className="space-y-2">
            {roleCounts.map(([name, count]) => (
              <div key={String(name)} className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-sm">
                <span className="text-gray-700">{name}</span>
                <span className="font-semibold text-gray-900">{count}</span>
              </div>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Users">
          {error ? <p className="mb-2 text-sm font-medium text-red-600">{error}</p> : null}
          <div className="space-y-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users..."
              className="h-10 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
            />
            {rows.map((user) => (
              <article key={String(user.id)} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50">
                <div>
                  <p className="font-semibold text-gray-900">{user.name}</p>
                  <p className="text-sm text-gray-600">{user.email}</p>
                  <p className="text-xs text-gray-500">
                    {user.role} · {user.department}
                  </p>
                </div>
                <div className="flex gap-2">
                  <span className={`rounded-md px-2 py-1 text-xs font-medium ${user.status === "Active" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-700"}`}>
                    {user.status}
                  </span>
                  <button onClick={() => setInfo(`Edit action opened for ${user.name}.`)} className="rounded-md border border-gray-300 px-2.5 py-1 text-xs text-gray-700">Edit</button>
                  <button onClick={() => setInfo(`Viewing profile for ${user.name}.`)} className="rounded-md border border-gray-300 px-2.5 py-1 text-xs text-gray-700">View</button>
                </div>
              </article>
            ))}
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
