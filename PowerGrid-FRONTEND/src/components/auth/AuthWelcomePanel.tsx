import { Zap } from "lucide-react";
import { BrandLogo } from "../brand/BrandLogo";

type AuthWelcomePanelProps = {
  description: string;
  footer?: string;
};

export function AuthWelcomePanel({
  description,
  footer = "Trusted utility platform",
}: AuthWelcomePanelProps) {
  return (
    <section className="relative hidden overflow-hidden bg-gradient-to-b from-[#eaf3fc] via-[#f8fbff] to-[#dbeafe] p-7 lg:flex lg:flex-col lg:justify-between">
      <div className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-white/50 blur-xl" />
      <div className="absolute -bottom-16 right-4 h-44 w-44 rounded-full bg-blue-200/60 blur-xl" />

      <div className="relative z-10">
        <BrandLogo size="sm" className="mb-4" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#005BAA]">Welcome</p>
        <p className="mt-2 max-w-[15rem] text-[13px] leading-5 text-[#003F7D]/80">{description}</p>
      </div>

      <div className="relative z-10 mt-6 rounded-2xl bg-white/75 p-3.5 shadow-sm ring-1 ring-blue-100/80">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#005BAA] to-[#003F7D] text-white">
            <Zap className="h-4 w-4" />
          </div>
          <p className="text-[12px] font-medium text-[#003F7D]">{footer}</p>
        </div>
      </div>
    </section>
  );
}
