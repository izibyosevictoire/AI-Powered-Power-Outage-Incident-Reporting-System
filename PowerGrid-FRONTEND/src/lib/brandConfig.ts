export const APP_NAME = "PowerGrid";
export const APP_FULL_TITLE = "AI-Powered Power Outage Incident Reporting System";
export const APP_ORGANIZATION = "Energy Utility Corporation Limited (EUCL)";

export const EUCL_NAME = "EUCL";
export const EUCL_FULL_NAME = "Energy Utility Corporation Limited";
export const EUCL_DEPARTMENT = "PowerGrid Department";
export const EUCL_ADDRESS = "KN82 ST3, Nyarugenge District, Kigali City, P.O. Box 5634 Kigali, Rwanda";
export const EUCL_CONTACT = "TEL: 0799373402, email: info@eucl.reg.rw, website: www.reg.rw";

/** EUCL PowerGrid brand palette */
export const brandColors = {
  primary: "#005BAA",
  primaryDark: "#003F7D",
  primaryMid: "#0066C5",
  primaryLight: "#EAF3FC",
  primaryMuted: "#E8F4FD",
  accentSoft: "#D6EBFA",
  pageBg: "#f3f8fe",
} as const;

/** Chart series colors — aligned with brand */
export const chartColors = [
  brandColors.primary,
  brandColors.primaryDark,
  "#059669",
  "#EA580C",
  "#0D9488",
  "#64748B",
] as const;

export const chartPrimary = brandColors.primary;
export const chartPrimaryDark = brandColors.primaryDark;
export const chartSuccess = "#059669";
export const chartWarning = "#EA580C";

export const btnPrimary =
  "rounded-lg bg-[#005BAA] px-4 py-2 text-sm font-semibold text-white hover:bg-[#003F7D] disabled:cursor-not-allowed disabled:opacity-60";

export const btnPrimaryCompact = "h-10 rounded-lg bg-[#005BAA] px-4 text-sm font-semibold text-white hover:bg-[#003F7D] disabled:opacity-60";

export const btnPrimarySm =
  "rounded-md bg-[#005BAA] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#003F7D] disabled:opacity-50";

export const btnPrimaryBlock =
  "w-full rounded-lg bg-[#005BAA] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#003F7D] disabled:cursor-not-allowed disabled:opacity-70";

export const btnSecondary =
  "rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60";

export function tabButtonClass(active: boolean) {
  return active
    ? "rounded-lg bg-[#005BAA] px-4 py-2 text-sm font-medium text-white"
    : "rounded-lg border border-blue-100 bg-white px-4 py-2 text-sm font-medium text-[#005BAA] hover:bg-[#EAF3FC]";
}

export function presetButtonClass(active: boolean) {
  return `rounded-lg border px-3 py-1.5 text-xs font-medium ${
    active
      ? "border-[#005BAA] bg-[#005BAA] text-white"
      : "border-blue-100 bg-white text-[#005BAA] hover:bg-[#EAF3FC]"
  }`;
}

export function presetCustomBadgeClass(active: boolean) {
  return `rounded-lg border px-3 py-1.5 text-xs font-medium ${
    active ? "border-[#005BAA] bg-[#EAF3FC] text-[#003F7D]" : "border-gray-200 bg-gray-50 text-gray-500"
  }`;
}

export const selectionActive = "border-[#005BAA] bg-[#EAF3FC]";
export const selectionInactive = "border-gray-200 hover:bg-gray-50";

export const linkPrimary = "font-medium text-[#005BAA] hover:text-[#003F7D]";
export const linkPrimaryUnderline = "text-xs font-medium text-[#005BAA] hover:underline";

export const bodyTextClass = "text-sm text-gray-700";
export const mutedTextClass = "text-xs text-gray-500";

/** Semantic messages — error / warning / info / success (independent of brand blue) */
export type MessageTone = "error" | "warning" | "info" | "success";

const MESSAGE_TONE_CLASS: Record<MessageTone, { panel: string; inline: string; compact: string; dot: string }> = {
  error: {
    panel: "rounded-lg border border-red-200 bg-red-50 text-red-900",
    inline: "text-sm font-medium text-red-800",
    compact: "text-[11px] font-medium text-red-800",
    dot: "bg-red-500",
  },
  warning: {
    panel: "rounded-lg border border-amber-200 bg-amber-50 text-amber-950",
    inline: "text-sm font-medium text-amber-900",
    compact: "text-[11px] font-medium text-amber-900",
    dot: "bg-amber-500",
  },
  info: {
    panel: "rounded-lg border border-blue-100 bg-[#EAF3FC] text-[#003F7D]",
    inline: "text-sm font-medium text-[#005BAA]",
    compact: "text-[11px] font-medium text-[#005BAA]",
    dot: "bg-[#005BAA]",
  },
  success: {
    panel: "rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900",
    inline: "text-sm font-medium text-emerald-800",
    compact: "text-[11px] font-medium text-emerald-800",
    dot: "bg-emerald-500",
  },
};

export function messagePanelClass(tone: MessageTone, padding = "px-3 py-2 text-sm") {
  return `${MESSAGE_TONE_CLASS[tone].panel} ${padding}`;
}

export function messageInlineClass(tone: MessageTone) {
  return MESSAGE_TONE_CLASS[tone].inline;
}

export function messageCompactClass(tone: MessageTone) {
  return MESSAGE_TONE_CLASS[tone].compact;
}

export function messageDotClass(tone: MessageTone) {
  return MESSAGE_TONE_CLASS[tone].dot;
}

export const infoPanelClass = "rounded-lg border border-blue-100 bg-[#EAF3FC] px-4 py-3 text-sm text-[#003F7D]";
export const accentPanelClass = infoPanelClass;
export const progressBarClass = "bg-[#005BAA]";
export const statTonePrimary = "bg-[#EAF3FC] text-[#005BAA]";
export const statToneBlue = statTonePrimary;
export const statValueClass = "text-xl font-bold leading-tight text-[#003F7D] sm:text-2xl";

export const pageTitleClass = "text-lg font-bold leading-tight text-[#003F7D] sm:text-xl";
export const pageSubtitleClass = "mt-0.5 text-xs leading-5 text-[#005BAA] sm:text-sm";
export const sectionTitleClass = "text-sm font-semibold text-[#003F7D]";
export const sectionSubtitleClass = "mt-0.5 text-xs text-[#005BAA]";

export const dashboardSectionTitleClass = "text-xs font-semibold text-[#003F7D]";
export const dashboardStatLabelClass = "truncate text-[11px] font-medium text-[#005BAA] sm:text-xs";
export const dashboardStatValueClass = "text-xl font-bold leading-none text-[#003F7D] sm:mt-2 sm:text-2xl";
export const dashboardSummaryClass = "text-sm font-medium text-[#003F7D] sm:text-[15px]";
export const dashboardLinkClass = "shrink-0 text-[11px] font-medium text-[#005BAA] hover:text-[#003F7D]";
export const dashboardTileClass =
  "flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-2xl border border-blue-100 bg-white p-2 text-center text-[11px] font-semibold leading-tight text-[#005BAA] shadow-[0_4px_16px_rgba(0,63,125,0.06)] transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_8px_24px_rgba(0,63,125,0.1)] sm:min-h-[4rem] sm:text-[12px]";
export const dashboardTilePrimaryClass =
  "flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-2xl border border-[#005BAA]/25 bg-gradient-to-br from-[#EAF3FC] to-white p-2 text-center text-[11px] font-semibold leading-tight text-[#005BAA] shadow-[0_4px_16px_rgba(0,63,125,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,63,125,0.1)] sm:min-h-[4rem] sm:text-[12px]";
export const dashboardIconNeutralClass = "bg-gradient-to-br from-[#E8F4FD] to-[#D6EBFA] text-[#005BAA]";
export const dashboardHeaderClass = "border-b border-blue-100 bg-gradient-to-r from-[#EAF3FC]/80 to-white px-3 py-2.5 sm:px-4";

export const cardClass = "rounded-lg border border-blue-100 bg-white shadow-sm";
export const cardHeaderClass = "border-b border-blue-100";
