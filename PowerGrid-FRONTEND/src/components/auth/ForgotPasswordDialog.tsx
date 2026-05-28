import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../app/components/ui/dialog";
import { requestForgotPasswordApi, resetForgotPasswordApi } from "../../lib/authApi";
import {
  authAlertErrorClass,
  authAlertInfoClass,
  authBodyClass,
  authInputClass,
  authLabelClass,
  authTextButtonClass,
  authPrimaryButtonClass,
  authTitleClass,
} from "./authUi";
import { PasswordField } from "../common/PasswordField";

type ForgotPasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultEmail?: string;
};

const authOutlineButtonClass =
  "h-8 rounded-lg border border-blue-200/60 px-3 text-[12px] font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60";

export function ForgotPasswordDialog({ open, onOpenChange, defaultEmail = "" }: ForgotPasswordDialogProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setEmail("");
      setCode("");
      setNewPassword("");
      setConfirmPassword("");
      setCodeSent(false);
      setMessage("");
      setError("");
      setIsSubmitting(false);
      return;
    }
    if (defaultEmail) setEmail(defaultEmail);
  }, [open, defaultEmail]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="gap-0 overflow-hidden border-0 bg-gradient-to-b from-[#005BAA] to-[#003F7D] p-5 text-white sm:max-w-[300px] [&>button]:text-blue-100 [&>button]:hover:bg-white/10 [&>button]:hover:text-white"
      >
        <DialogHeader className="gap-1 pr-6 text-left">
          <DialogTitle className={authTitleClass}>Reset password</DialogTitle>
          <DialogDescription className={authBodyClass}>
            {codeSent
              ? "Enter the code from your email and choose a new password."
              : "We will email you a reset code for your account."}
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

            if (!codeSent) {
              try {
                const response = await requestForgotPasswordApi(email);
                setCodeSent(true);
                setMessage(response.message);
              } catch (apiError) {
                setError(apiError instanceof Error ? apiError.message : "Unable to request reset code.");
              } finally {
                setIsSubmitting(false);
              }
              return;
            }

            try {
              const response = await resetForgotPasswordApi({
                email,
                code: code.trim(),
                newPassword,
                confirmPassword,
              });
              setMessage(response.message);
              window.setTimeout(() => onOpenChange(false), 1500);
            } catch (apiError) {
              setError(apiError instanceof Error ? apiError.message : "Unable to reset password.");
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
            <label htmlFor="forgot-email" className={authLabelClass}>
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              readOnly={codeSent}
              className={authInputClass}
              placeholder="you@example.com"
              autoComplete="off"
            />
          </div>

          {codeSent ? (
            <>
              <div className="space-y-1">
                <label htmlFor="forgot-code" className={authLabelClass}>
                  Reset code
                </label>
                <input
                  id="forgot-code"
                  required
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className={authInputClass}
                  placeholder="6-digit code"
                  maxLength={6}
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="forgot-new-password" className={authLabelClass}>
                  New password
                </label>
                <PasswordField
                  id="forgot-new-password"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="New password"
                  inputClassName={authInputClass}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="forgot-confirm-password" className={authLabelClass}>
                  Confirm password
                </label>
                <PasswordField
                  id="forgot-confirm-password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="Repeat password"
                  inputClassName={authInputClass}
                  autoComplete="new-password"
                  required
                />
              </div>
            </>
          ) : null}

          <div className="flex justify-center pt-0.5">
            <button type="submit" disabled={isSubmitting} className={authPrimaryButtonClass}>
              {isSubmitting ? "Please wait..." : codeSent ? "Reset password" : "Send reset code"}
            </button>
          </div>

          {codeSent ? (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setError("");
                  setMessage("");
                  try {
                    const response = await requestForgotPasswordApi(email);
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
