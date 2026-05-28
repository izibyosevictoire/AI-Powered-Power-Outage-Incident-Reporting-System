import { Zap } from "lucide-react";
import { cn } from "../../app/components/ui/utils";

type BrandLogoProps = {
  /** Light backgrounds (landing header); onDark for auth form panel */
  variant?: "default" | "onDark";
  /** md = landing header; sm = auth forms */
  size?: "sm" | "md";
  className?: string;
  showName?: boolean;
};

/** Same mark as the landing page header: gradient tile + Zap + PowerGrid */
export function BrandLogo({
  variant = "default",
  size = "md",
  className,
  showName = true,
}: BrandLogoProps) {
  const iconBox = size === "sm" ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-xl";
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const nameClass = size === "sm" ? "text-sm font-semibold" : "text-base font-bold";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "flex shrink-0 items-center justify-center bg-gradient-to-br from-[#005BAA] to-[#003F7D] text-white shadow-sm",
          iconBox,
        )}
      >
        <Zap className={icon} />
      </div>
      {showName ? (
        <span className={cn(nameClass, variant === "onDark" ? "text-white" : "text-[#003F7D]")}>PowerGrid</span>
      ) : null}
    </div>
  );
}
