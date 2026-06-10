import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../app/components/ui/alert-dialog";

type SettingsToggleRowProps = {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onConfirmChange: (next: boolean) => void | Promise<void>;
};

export function SettingsToggleRow({ label, description, checked, disabled, onConfirmChange }: SettingsToggleRowProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  function requestChange(next: boolean) {
    if (disabled || saving || next === checked) return;
    setPending(next);
    setOpen(true);
  }

  async function confirm() {
    if (pending === null) return;
    try {
      setSaving(true);
      await onConfirmChange(pending);
      setOpen(false);
    } finally {
      setSaving(false);
      setPending(null);
    }
  }

  const enabling = pending === true;

  return (
    <>
      <div className="flex items-start justify-between gap-3 rounded-lg border border-gray-100 bg-[#FFFFFF]/60 px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-gray-900">{label}</p>
          <p className="mt-0.5 text-[11px] leading-snug text-gray-600">{description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled || saving}
          onClick={() => requestChange(!checked)}
          className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
            checked ? "bg-[#005BAA]" : "bg-gray-300"
          } disabled:opacity-50`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
              checked ? "translate-x-4" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      <AlertDialog open={open} onOpenChange={(value) => !saving && setOpen(value)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{enabling ? "Enable this option?" : "Turn off this option?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {enabling
                ? `Are you sure you want to enable "${label}"?`
                : `Are you sure you want to disable "${label}"? You can turn it back on anytime.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void confirm();
              }}
              className="bg-[#005BAA] hover:bg-[#003F7D]"
            >
              {saving ? "Saving..." : "Yes, continue"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
