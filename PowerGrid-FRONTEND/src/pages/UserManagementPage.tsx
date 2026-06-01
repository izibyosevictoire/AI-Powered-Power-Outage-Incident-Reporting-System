import { useCallback, useEffect, useMemo, useState } from "react";
import { AddUserDialog } from "../components/admin/AddUserDialog";
import { EditUserDialog } from "../components/admin/EditUserDialog";
import { ListPagination } from "../components/common/ListPagination";
import { PageHeader } from "../components/common/PageHeader";
import { SurfaceCard } from "../components/common/SurfaceCard";
import { usePagination } from "../hooks/usePagination";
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
import { deleteUserByAdminApi, getUsersApi, type AdminUser } from "../lib/adminApi";
import { useAuth } from "../hooks/useAuth";

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [deleteUser, setDeleteUser] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await getUsersApi();
      setUsers(rows);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const rows = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase()) ||
        (user.phone ?? "").toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const userPagination = usePagination(rows, 8, [search, roleFilter]);

  const roleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const user of users) counts.set(user.role, (counts.get(user.role) ?? 0) + 1);
    return Array.from(counts.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [users]);

  const roleFilters = useMemo(() => ["all", ...new Set(users.map((u) => u.role))], [users]);

  const canDelete = (user: AdminUser) => {
    if (user.role === "Administrator") return false;
    if (currentUser?.email && user.email.toLowerCase() === currentUser.email.toLowerCase()) return false;
    return true;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Invite, edit, or remove users. Public registration remains customer-only."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadUsers()}
              disabled={loading}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="rounded-lg bg-[#005BAA] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#003F7D]"
            >
              Invite user
            </button>
          </div>
        }
      />

      {info ? <p className="text-sm font-medium text-green-700">{info}</p> : null}

      <AddUserDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onCreated={(message) => {
          setInfo(message);
          void loadUsers();
        }}
      />

      <EditUserDialog
        user={editUser}
        open={Boolean(editUser)}
        onOpenChange={(open) => {
          if (!open) setEditUser(null);
        }}
        onSaved={() => {
          setInfo("User updated successfully.");
          void loadUsers();
        }}
      />

      <AlertDialog open={Boolean(deleteUser)} onOpenChange={(open) => !open && setDeleteUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteUser ? (
                <>
                  This permanently removes <span className="font-semibold text-gray-900">{deleteUser.name}</span> (
                  {deleteUser.email}). This cannot be undone.
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting || !deleteUser}
              className="bg-red-600 hover:bg-red-700"
              onClick={async (event) => {
                event.preventDefault();
                if (!deleteUser) return;
                setDeleting(true);
                setError("");
                try {
                  const response = await deleteUserByAdminApi(deleteUser.id);
                  setInfo(response.message);
                  setDeleteUser(null);
                  void loadUsers();
                } catch (deleteError) {
                  setError(deleteError instanceof Error ? deleteError.message : "Unable to delete user.");
                  setDeleteUser(null);
                } finally {
                  setDeleting(false);
                }
              }}
            >
              {deleting ? "Deleting…" : "Delete user"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="grid gap-6 lg:grid-cols-[1fr_3fr]">
        <SurfaceCard title="Roles">
          <div className="space-y-2">
            {roleCounts.length === 0 ? (
              <p className="text-sm text-gray-500">{loading ? "Loading…" : "No users yet."}</p>
            ) : (
              roleCounts.map(([name, count]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setRoleFilter(name)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors ${
                    roleFilter === name
                      ? "border-[#005BAA] bg-[#EAF3FC] text-[#003F7D]"
                      : "border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <span>{name}</span>
                  <span className="font-semibold">{count}</span>
                </button>
              ))
            )}
            {roleFilter !== "all" ? (
              <button
                type="button"
                onClick={() => setRoleFilter("all")}
                className="text-xs font-medium text-[#005BAA] hover:underline"
              >
                Show all roles
              </button>
            ) : null}
          </div>
        </SurfaceCard>

        <SurfaceCard title="Users">
          {error ? (
            <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <p className="font-medium">{error}</p>
              <p className="mt-1 text-xs text-red-600/90">
                Your users are not deleted—they are only hidden when the server cannot be reached. Click Refresh after
                the backend is running.
              </p>
              <button
                type="button"
                onClick={() => void loadUsers()}
                disabled={loading}
                className="mt-2 text-xs font-semibold text-[#005BAA] hover:underline disabled:opacity-60"
              >
                Try again
              </button>
            </div>
          ) : null}
          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search users…"
                className="h-10 flex-1 rounded-lg border border-gray-300 px-3 text-sm text-gray-700"
              />
              <select
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700"
              >
                {roleFilters.map((role) => (
                  <option key={role} value={role}>
                    {role === "all" ? "All roles" : role}
                  </option>
                ))}
              </select>
            </div>

            {loading ? <p className="text-sm text-gray-500">Loading users…</p> : null}

            {!loading && rows.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
                No users match your filters.
              </p>
            ) : null}

            {userPagination.paginatedItems.map((user) => (
              <article
                key={user.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50"
              >
                <div>
                  <p className="font-semibold text-gray-900">{user.name}</p>
                  <p className="text-sm text-gray-600">{user.email}</p>
                  <p className="text-xs text-gray-500">
                    {user.role}
                    {user.phone ? ` · ${user.phone}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
                    {user.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditUser(user)}
                    className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={!canDelete(user)}
                    title={
                      !canDelete(user)
                        ? user.role === "Administrator"
                          ? "Administrator accounts cannot be deleted here"
                          : "You cannot delete your own account"
                        : undefined
                    }
                    onClick={() => setDeleteUser(user)}
                    className="rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
            <ListPagination
              page={userPagination.page}
              totalPages={userPagination.totalPages}
              totalItems={userPagination.totalItems}
              pageSize={userPagination.pageSize}
              onPageChange={userPagination.setPage}
            />
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
