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
} as const;

/** Chart series colors — aligned with brand, not default Tailwind blue (#2563eb) */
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

export const infoPanelClass = "rounded-lg border border-blue-100 bg-[#EAF3FC] px-4 py-3 text-sm text-[#003F7D]";
export const progressBarClass = "bg-[#005BAA]";
export const statToneBlue = "bg-[#EAF3FC] text-[#005BAA]";
