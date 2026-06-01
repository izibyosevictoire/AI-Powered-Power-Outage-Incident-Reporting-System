/** Shared compact control styles for Settings pages */
export const settingsInputClass =
  "h-9 w-full rounded-lg border border-blue-100 bg-white px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-[#005BAA] focus:outline-none focus:ring-2 focus:ring-[#005BAA]/20";

export const settingsBtnPrimary =
  "inline-flex h-9 items-center justify-center rounded-lg bg-[#005BAA] px-4 text-xs font-semibold text-white transition hover:bg-[#003F7D] disabled:cursor-not-allowed disabled:opacity-60";

export const settingsBtnSecondary =
  "inline-flex h-9 items-center justify-center rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-[#005BAA] transition hover:bg-[#EAF3FC] disabled:cursor-not-allowed disabled:opacity-60";

export const settingsTabClass = (active: boolean) =>
  active
    ? "rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[#003F7D] shadow-sm"
    : "rounded-md px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-[#003F7D]";
