import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../app/components/ui/utils";

type IconTone = "blue" | "orange" | "teal";

const iconToneClass: Record<IconTone, string> = {
  blue: "bg-gradient-to-br from-[#E8F4FD] to-[#D6EBFA] text-[#005BAA]",
  orange: "bg-gradient-to-br from-[#FFF4ED] to-[#FFE8D9] text-[#EA580C]",
  teal: "bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] text-[#059669]",
};

export function LandingCard({
  children,
  className,
  hover = true,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-2xl border border-blue-100/90 bg-white p-6",
        "shadow-[0_4px_24px_rgba(0,63,125,0.06)]",
        hover && "transition-all duration-300 hover:-translate-y-1 hover:border-blue-200/90 hover:shadow-[0_12px_32px_rgba(0,63,125,0.1)]",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#005BAA]/[0.03]" />
      {children}
    </div>
  );
}

export function LandingIconBadge({ icon: Icon, tone = "blue" }: { icon: LucideIcon; tone?: IconTone }) {
  return (
    <div
      className={cn(
        "mb-4 flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm",
        iconToneClass[tone],
      )}
    >
      <Icon className="h-6 w-6" strokeWidth={2} />
    </div>
  );
}

export function LandingSectionHeading({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  centered?: boolean;
}) {
  return (
    <div className={cn("mb-10", centered && "mx-auto max-w-2xl text-center")}>
      <span className="inline-flex rounded-full bg-[#EAF3FC] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#005BAA]">
        {eyebrow}
      </span>
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#003F7D] md:text-3xl">{title}</h2>
      {description ? <p className="mt-3 text-base leading-relaxed text-gray-600 md:text-lg">{description}</p> : null}
    </div>
  );
}

export const landingLinkClass =
  "text-sm font-medium text-gray-700 transition-colors hover:text-[#005BAA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005BAA]/30 focus-visible:rounded";

export const landingButtonClass =
  "inline-flex h-10 w-auto self-start items-center justify-center rounded-xl bg-[#005BAA] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#003F7D] hover:shadow-md";

export const landingButtonOutlineClass =
  "inline-flex h-10 w-full items-center justify-center rounded-xl border-2 border-[#005BAA]/20 bg-[#F8FBFF] text-sm font-semibold text-[#005BAA] transition hover:border-[#005BAA]/40 hover:bg-[#EAF3FC]";
