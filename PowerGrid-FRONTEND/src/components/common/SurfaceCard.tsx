import type { PropsWithChildren, ReactNode } from "react";
import { cardClass, cardHeaderClass, sectionSubtitleClass, sectionTitleClass } from "../../lib/brandConfig";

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
    <section className={`overflow-hidden ${cardClass} ${className ?? ""}`}>
      {(title || subtitle || right) && (
        <header className={`flex flex-wrap items-start justify-between gap-2 px-4 py-3 ${cardHeaderClass}`}>
          <div>
            {title ? <h2 className={sectionTitleClass}>{title}</h2> : null}
            {subtitle ? <p className={sectionSubtitleClass}>{subtitle}</p> : null}
          </div>
          {right}
        </header>
      )}
      <div className={`p-4 ${bodyClassName ?? ""}`}>{children}</div>
    </section>
  );
}
