import type { ReactNode } from "react";
import { pageSubtitleClass, pageTitleClass } from "../../lib/brandConfig";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h1 className={pageTitleClass}>{title}</h1>
        {subtitle ? <p className={pageSubtitleClass}>{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
