import { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../app/components/ui/dialog";
import { completeFirstLoginPasswordApi, loginApi, resendVerificationApi, verifyEmailApi } from "../../lib/authApi";
import type { User } from "../../types/app";
import {
  authAlertErrorClass,
  authAlertInfoClass,
  authBodyClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authTextButtonClass,
  authTitleClass,
} from "./authUi";
import { PasswordField } from "../common/PasswordField";

type FirstLoginDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
  currentPassword: string;
  onSuccess: (user: User) => void;
};

const authOutlineButtonClass =
  "h-8 rounded-lg border border-blue-200/60 px-3 text-[12px] font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60";

export function FirstLoginDialog({
  open,
  onOpenChange,
  email,
  currentPassword,
  onSuccess,
}: FirstLoginDialogProps) {
  const [step, setStep] = useState<"password" | "verify">("password");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [savedPassword, setSavedPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const codeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setStep("password");
      setNewPassword("");
      setConfirmPassword("");
      setVerificationCode("");
      setSavedPassword("");
      setMessage("");
      setError("");
      setIsSubmitting(false);
    }
  }, [open]);

  useEffect(() => {
    if (open && step === "verify") {
      const timer = window.setTimeout(() => codeInputRef.current?.focus(), 50);
      return () => window.clearTimeout(timer);
    }
  }, [open, step]);

  const finishLogin = async (password: string) => {
    const user = await loginApi(email, password);
    onSuccess({ ...user, mustChangePassword: false });
    onOpenChange(false);
  };

  const preventDismiss = step === "verify" || isSubmitting;

  const handleOpenChange = (next: boolean) => {
    if (!next && preventDismiss) return;
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={`gap-0 overflow-hidden border-0 bg-gradient-to-b from-[#005BAA] to-[#003F7D] p-5 text-white sm:max-w-[300px] ${
          preventDismiss ? "[&>button]:hidden" : "[&>button]:text-blue-100 [&>button]:hover:bg-white/10 [&>button]:hover:text-white"
        }`}
        onInteractOutside={(event) => {
          if (preventDismiss) event.preventDefault();
        }}
        onEscapeKeyDown={(event) => {
          if (preventDismiss) event.preventDefault();
        }}
      >
        <DialogHeader className="gap-1 pr-6 text-left">
          <DialogTitle className={authTitleClass}>
            {step === "password" ? "Set your password" : "Verify your email"}
          </DialogTitle>
          <DialogDescription className={authBodyClass}>
            {step === "password"
              ? "Replace your temporary password with a private one."
              : "Enter the 6-digit code we sent to your email, like account registration."}
          </DialogDescription>
        </DialogHeader>

        <form
          className="mt-3 space-y-2.5"
          autoComplete="off"
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
            setMessage("");
            setIsSubmitting(true);

            try {
              if (step === "password") {
                if (newPassword.length < 8) {
                  setError("Password must be at least 8 characters.");
                  return;
                }
                if (newPassword !== confirmPassword) {
                  setError("Passwords do not match.");
                  return;
                }

                const response = await completeFirstLoginPasswordApi({
                  email,
                  currentPassword,
                  newPassword,
                  confirmPassword,
                });

                setSavedPassword(newPassword);

                if (response.verificationRequired) {
                  setStep("verify");
                  setMessage(response.message);
                  return;
                }

                await finishLogin(newPassword);
                return;
              }

              await verifyEmailApi(email, verificationCode.trim());
              await finishLogin(savedPassword);
            } catch (apiError) {
              setError(apiError instanceof Error ? apiError.message : "Unable to complete setup.");
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          {error ? (
            <div className={authAlertErrorClass}>
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}
          {message ? <p className={authAlertInfoClass}>{message}</p> : null}

          <div className="space-y-1">
            <label className={authLabelClass}>Email</label>
            <input type="email" value={email} readOnly className={`${authInputClass} bg-white/10 opacity-90`} />
          </div>

          {step === "password" ? (
            <>
              <div className="space-y-1">
                <label htmlFor="first-login-new" className={authLabelClass}>
                  New password
                </label>
                <PasswordField
                  id="first-login-new"
                  name="pg-first-login-new"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="At least 8 characters"
                  inputClassName={authInputClass}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="first-login-confirm" className={authLabelClass}>
                  Confirm password
                </label>
                <PasswordField
                  id="first-login-confirm"
                  name="pg-first-login-confirm"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="Repeat password"
                  inputClassName={authInputClass}
                  autoComplete="new-password"
                  required
                />
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <label htmlFor="first-login-code" className={authLabelClass}>
                Verification code
              </label>
              <input
                ref={codeInputRef}
                id="first-login-code"
                name="pg-first-login-code"
                required
                value={verificationCode}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 6);
                  setVerificationCode(digits);
                }}
                className={authInputClass}
                placeholder="6-digit code"
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
              />
            </div>
          )}

          <div className="flex justify-center pt-0.5">
            <button type="submit" disabled={isSubmitting} className={authPrimaryButtonClass}>
              {isSubmitting
                ? "Please wait..."
                : step === "password"
                  ? "Save password"
                  : "Verify and continue"}
            </button>
          </div>

          {step === "verify" ? (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setError("");
                  setMessage("");
                  try {
                    const response = await resendVerificationApi(email);
                    setMessage(response.message);
                  } catch (apiError) {
                    setError(apiError instanceof Error ? apiError.message : "Unable to resend code.");
                  }
                }}
                className={authOutlineButtonClass}
              >
                Resend code
              </button>
            </div>
          ) : null}

          <p className="text-center">
            <button type="button" onClick={() => onOpenChange(false)} className={authTextButtonClass}>
              Back to sign in
            </button>
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
