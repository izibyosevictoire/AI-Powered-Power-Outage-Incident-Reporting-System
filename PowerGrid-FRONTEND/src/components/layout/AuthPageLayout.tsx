import type { PropsWithChildren } from "react";
import { AppFooter } from "./AppFooter";

export function AuthPageLayout({ children }: PropsWithChildren) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <div className="flex flex-1 flex-col">{children}</div>
      <AppFooter />
    </div>
  );
}
