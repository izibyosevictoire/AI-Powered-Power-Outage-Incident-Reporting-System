import { useEffect, useState } from "react";
import { Mail, Pencil, Phone } from "lucide-react";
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
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdministrator = user?.role === "Administrator";

  useEffect(() => {
    if (!user || !open) return;
    setFullName(user.name);
    setEmail(user.email);
    setPhone(user.phone ?? "");
    setRole(displayRoleToAssignable(user.role));
    setError("");
  }, [user, open]);

  const inputClass =
    "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 shadow-sm outline-none transition focus:border-[#005BAA] focus:ring-2 focus:ring-[#005BAA]/20";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden border-0 p-0 sm:max-w-md">
        <div className="bg-gradient-to-br from-[#003F7D] to-[#005BAA] px-6 py-5 text-white">
          <DialogHeader className="space-y-2 text-left">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <Pencil className="h-5 w-5" />
            </div>
            <DialogTitle className="text-xl font-bold text-white">Edit user</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-blue-100">
              Update name, email, phone, or role. Password is not shown here.
            </DialogDescription>
          </DialogHeader>
        </div>

        {user ? (
          <form
            className="space-y-4 bg-white px-6 py-5"
            autoComplete="off"
            onSubmit={async (event) => {
              event.preventDefault();
              setError("");
              setIsSubmitting(true);
              try {
                await updateUserByAdminApi(user.id, {
                  fullName: fullName.trim(),
                  email: email.trim(),
                  phone: phone.trim(),
                  role: isAdministrator ? "Administrator" : toApiRole(role),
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
            {error ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            ) : null}

            <div className="space-y-1.5">
              <label htmlFor="pg-edit-name" className="text-sm font-medium text-gray-700">
                Full name
              </label>
              <input
                id="pg-edit-name"
                name="pg-edit-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
                autoComplete="off"
                data-1p-ignore
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pg-edit-email" className="text-sm font-medium text-gray-700">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="pg-edit-email"
                  name="pg-edit-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputClass} pl-10`}
                  autoComplete="off"
                  data-1p-ignore
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pg-edit-phone" className="text-sm font-medium text-gray-700">
                Phone number
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="pg-edit-phone"
                  name="pg-edit-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`${inputClass} pl-10`}
                  autoComplete="off"
                  data-1p-ignore
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-sm font-medium text-gray-700">Role</span>
              {isAdministrator ? (
                <p className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-700">
                  Administrator (cannot be changed here)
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
            </div>

            <div className="flex gap-2 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-11 flex-1 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-11 flex-1 rounded-xl bg-[#005BAA] text-sm font-semibold text-white hover:bg-[#003F7D] disabled:opacity-60"
              >
                {isSubmitting ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
