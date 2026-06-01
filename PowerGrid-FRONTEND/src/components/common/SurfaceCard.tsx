import type { PropsWithChildren, ReactNode } from "react";

interface SurfaceCardProps extends PropsWithChildren {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function SurfaceCard({
  title,
  subtitle,
  right,
  className,
  bodyClassName,
  children,
}: SurfaceCardProps) {
  return (
    <section className={`overflow-hidden rounded-lg border border-blue-100 bg-white shadow-sm ${className ?? ""}`}>
      {(title || subtitle || right) && (
        <header className="flex flex-wrap items-start justify-between gap-2 border-b border-blue-100 px-4 py-3">
          <div>
            {title ? <h2 className="text-sm font-semibold text-[#003F7D]">{title}</h2> : null}
            {subtitle ? <p className="mt-0.5 text-xs text-[#005BAA]">{subtitle}</p> : null}
          </div>
          {right}
        </header>
      )}
      <div className={`p-4 ${bodyClassName ?? ""}`}>{children}</div>
    </section>
  );
}
