/** Compact but readable auth typography (~13px body) */
export const authTitleClass = "text-lg font-semibold tracking-tight text-white";

export const authBodyClass = "text-[13px] leading-snug text-blue-100";

/** Plain footer / helper copy (not a link) */
export const authFooterTextClass = "text-[12px] text-blue-100";

/** Clickable text: no underline; hover brightens */
export const authActionLinkClass =
  "font-semibold text-blue-100 no-underline transition-colors hover:text-white focus-visible:outline-none focus-visible:text-white";

/** Smaller inline links (terms, privacy) */
export const authInlineLinkClass =
  "font-medium text-blue-100 no-underline transition-colors hover:text-white focus-visible:outline-none focus-visible:text-white";

/** Text buttons (e.g. forgot password, back to sign in) */
export const authTextButtonClass =
  "text-[13px] text-blue-100 no-underline transition-colors hover:text-white focus-visible:outline-none focus-visible:text-white";

export const authInputClass =
  "h-8 w-full rounded-lg border border-blue-200/50 bg-white/10 px-2.5 text-[13px] text-white placeholder:text-blue-100/55 transition focus:border-white/40 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/25";

export const authLabelClass = "text-[12px] font-medium text-blue-50";

export const authPrimaryButtonClass =
  "h-8 w-full max-w-[168px] rounded-lg bg-white text-[13px] font-semibold text-[#005BAA] shadow-md transition hover:bg-[#EAF3FC] disabled:cursor-not-allowed disabled:opacity-70";

export const authAlertErrorClass =
  "flex items-start gap-2 rounded-lg border border-red-300/40 bg-red-500/15 px-2.5 py-2 text-[12px] leading-snug text-blue-50";

export const authAlertInfoClass =
  "flex items-start gap-2 rounded-lg border border-blue-300/40 bg-white/10 px-2.5 py-2 text-[12px] leading-snug text-blue-50";
