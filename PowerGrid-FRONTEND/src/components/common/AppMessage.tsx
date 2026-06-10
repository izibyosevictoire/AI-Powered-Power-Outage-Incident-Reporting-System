import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "../../app/components/ui/utils";
import { messageInlineClass, messagePanelClass, type MessageTone } from "../../lib/brandConfig";

const ICONS = {
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  success: CheckCircle2,
} as const;

type AppMessageProps = {
  tone: MessageTone;
  children: ReactNode;
  className?: string;
  compact?: boolean;
};

/** Semantic alert — error (red), warning (amber), info (slate), success (green). */
export function AppMessage({ tone, children, className, compact }: AppMessageProps) {
  const Icon = ICONS[tone];
  return (
    <div
      className={cn(
        messagePanelClass(tone),
        compact && "px-2.5 py-1.5 text-xs",
        "flex items-start gap-2",
        className,
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon className={cn("mt-0.5 shrink-0", compact ? "h-3.5 w-3.5" : "h-4 w-4")} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Single-line message without icon box (forms, dashboards). */
export function AppMessageInline({
  tone,
  children,
  className,
}: {
  tone: MessageTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn(messageInlineClass(tone), className)} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
