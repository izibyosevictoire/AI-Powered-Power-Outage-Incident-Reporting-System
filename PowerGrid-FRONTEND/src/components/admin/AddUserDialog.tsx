import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../app/components/ui/dialog";
import { createUserByAdminApi, type AdminAssignableRole } from "../../lib/adminApi";
import { RWANDA_DISTRICTS } from "../../lib/rwandaMap";

type AddUserDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (message: string) => void;
};

const ROLE_OPTIONS: { value: AdminAssignableRole; label: string }[] = [
  { value: "customer", label: "Customer" },
  { value: "technician", label: "Technician" },
  { value: "supervisor", label: "Supervisor" },
];

export function AddUserDialog({ open, onOpenChange, onCreated }: AddUserDialogProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<AdminAssignableRole>("technician");
  const [workAddress, setWorkAddress] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isTechnician = role === "technician";

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setPhone("");
    setRole("technician");
    setWorkAddress("");
    setError("");
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) resetForm();
    onOpenChange(next);
  };

  const inputClass =
    "h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-[#005BAA] focus:ring-1 focus:ring-[#005BAA]/30";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="gap-4 p-5 sm:max-w-md">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-lg font-semibold text-gray-900">Invite user</DialogTitle>
          <DialogDescription className="text-xs text-gray-500">
            A temporary password is emailed; they set a new one on first sign-in. Technicians need a work address for AI crew dispatch.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-3"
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
              const response = await createUserByAdminApi({
                fullName: fullName.trim(),
                email: email.trim(),
                phone: phone.trim(),
                role,
                region: workAddress.trim(),
              });
              onCreated(response.message);
              handleOpenChange(false);
            } catch (submitError) {
              setError(submitError instanceof Error ? submitError.message : "Unable to send invite.");
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          {error ? (
            <p className="rounded-lg border border-gray-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700">{error}</p>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2 space-y-1">
              <label htmlFor="pg-invite-name" className="text-xs font-medium text-gray-700">
                Full name
              </label>
              <input
                id="pg-invite-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
                placeholder="Jane Uwase"
                autoComplete="off"
              />
            </div>

            <div className="col-span-2 space-y-1">
              <label htmlFor="pg-invite-email" className="text-xs font-medium text-gray-700">
                Email
              </label>
              <input
                id="pg-invite-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="name@company.com"
                autoComplete="off"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pg-invite-phone" className="text-xs font-medium text-gray-700">
                Phone
              </label>
              <input
                id="pg-invite-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
                placeholder="+250 7XX XXX XXX"
                autoComplete="off"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="pg-invite-role" className="text-xs font-medium text-gray-700">
                Role
              </label>
              <select
                id="pg-invite-role"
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
            </div>

            {isTechnician ? (
              <div className="col-span-2 space-y-1">
                <label htmlFor="pg-invite-work-address" className="text-xs font-medium text-gray-700">
                  Work address <span className="text-red-600">*</span>
                </label>
                <input
                  id="pg-invite-work-address"
                  list="pg-invite-districts"
                  required
                  value={workAddress}
                  onChange={(e) => setWorkAddress(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Nyagatare"
                />
                <datalist id="pg-invite-districts">
                  {RWANDA_DISTRICTS.map((district) => (
                    <option key={district} value={district} />
                  ))}
                </datalist>
                <p className="text-[11px] text-gray-500">Used by AI dispatch to recommend the nearest crew.</p>
              </div>
            ) : null}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="h-9 flex-1 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 flex-1 rounded-lg bg-[#005BAA] text-sm font-semibold text-white hover:bg-[#003F7D] disabled:opacity-60"
            >
              {isSubmitting ? "Sending..." : "Send invite"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
