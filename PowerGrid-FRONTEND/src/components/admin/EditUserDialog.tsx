import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../app/components/ui/dialog";
import {
  displayRoleToAssignable,
  updateUserByAdminApi,
  type AdminAssignableRole,
  type AdminUser,
} from "../../lib/adminApi";
import { toApiRole } from "../../lib/roles";
import { RWANDA_DISTRICTS } from "../../lib/rwandaMap";

type EditUserDialogProps = {
  user: AdminUser | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
};

const ROLE_OPTIONS: { value: AdminAssignableRole; label: string }[] = [
  { value: "customer", label: "Customer" },
  { value: "technician", label: "Technician" },
  { value: "supervisor", label: "Supervisor" },
];

export function EditUserDialog({ user, open, onOpenChange, onSaved }: EditUserDialogProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<AdminAssignableRole>("customer");
  const [workAddress, setWorkAddress] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdministrator = user?.role === "Administrator";
  const isTechnician = !isAdministrator && role === "technician";

  useEffect(() => {
    if (!user || !open) return;
    setFullName(user.name);
    setEmail(user.email);
    setPhone(user.phone ?? "");
    setRole(displayRoleToAssignable(user.role));
    setWorkAddress(user.region === "N/A" ? "" : user.region);
    setError("");
  }, [user, open]);

  const inputClass =
    "h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-[#005BAA] focus:ring-1 focus:ring-[#005BAA]/30";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden border-0 p-0 sm:max-w-sm">
        <div className="bg-gradient-to-br from-[#003F7D] to-[#005BAA] px-4 py-3 text-white">
          <DialogHeader className="space-y-1 text-left">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                <Pencil className="h-4 w-4" />
              </div>
              <DialogTitle className="text-base font-semibold text-white">Edit user</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-blue-100">
              Update account details. Technicians need a work address for dispatch routing.
            </DialogDescription>
          </DialogHeader>
        </div>

        {user ? (
          <form
            className="flex max-h-[min(70vh,480px)] flex-col bg-white"
            autoComplete="off"
            onSubmit={async (event) => {
              event.preventDefault();
              setError("");
              if (isTechnician && !workAddress.trim()) {
                setError("Work address is required for technicians.");
                return;
              }
              setIsSubmitting(true);
              try {
                await updateUserByAdminApi(user.id, {
                  fullName: fullName.trim(),
                  email: email.trim(),
                  phone: phone.trim(),
                  role: isAdministrator ? "Administrator" : toApiRole(role),
                  region: workAddress.trim(),
                  department: user.department === "N/A" ? "" : user.department,
                  address: "",
                });
                onSaved();
                onOpenChange(false);
              } catch (submitError) {
                setError(submitError instanceof Error ? submitError.message : "Unable to update user.");
              } finally {
                setIsSubmitting(false);
              }
            }}
          >
            <div className="space-y-3 overflow-y-auto px-4 py-3">
              {error ? (
                <p className="rounded-lg border border-gray-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">{error}</p>
              ) : null}

              <label className="block space-y-1">
                <span className="text-xs font-medium text-gray-700">Full name</span>
                <input
                  id="pg-edit-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputClass}
                  autoComplete="off"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-gray-700">Email</span>
                <input
                  id="pg-edit-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                  autoComplete="off"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-gray-700">Phone</span>
                  <input
                    id="pg-edit-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputClass}
                    autoComplete="off"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-gray-700">Role</span>
                  {isAdministrator ? (
                    <p className="flex h-9 items-center rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-700">
                      Administrator
                    </p>
                  ) : (
                    <select
                      id="pg-edit-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as AdminAssignableRole)}
                      className={inputClass}
                    >
                      {ROLE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
              </div>

              {isTechnician ? (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-gray-700">Work address</span>
                  <input
                    id="pg-edit-work-address"
                    list="pg-edit-districts"
                    required
                    value={workAddress}
                    onChange={(e) => setWorkAddress(e.target.value)}
                    className={inputClass}
                    placeholder="e.g. Nyagatare"
                  />
                  <datalist id="pg-edit-districts">
                    {RWANDA_DISTRICTS.map((district) => (
                      <option key={district} value={district} />
                    ))}
                  </datalist>
                  <span className="text-[11px] text-gray-500">Update when the technician moves to a new work area.</span>
                </label>
              ) : null}
            </div>

            <div className="flex shrink-0 gap-2 border-t border-gray-100 bg-white px-4 py-3">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-9 flex-1 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-9 flex-1 rounded-lg bg-[#005BAA] text-sm font-semibold text-white hover:bg-[#003F7D] disabled:opacity-60"
              >
                {isSubmitting ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
