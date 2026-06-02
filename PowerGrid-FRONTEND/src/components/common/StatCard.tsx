import type { StatCardItem } from "../../types/app";

const TONE_MAP: Record<StatCardItem["tone"], string> = {
  blue: "bg-[#EAF3FC] text-[#005BAA]",
  green: "bg-green-50 text-green-600",
  red: "bg-red-50 text-red-600",
  orange: "bg-orange-50 text-orange-600",
  purple: "bg-purple-50 text-purple-600",
  slate: "bg-gray-100 text-gray-600",
};

interface StatCardProps {
  item: StatCardItem;
}

export function StatCard({ item }: StatCardProps) {
  return (
    <article className="rounded-lg border border-blue-100 bg-white p-4 shadow-sm">
      <p className="text-xs text-[#005BAA]">{item.title}</p>
      <p className="mt-1 text-xl font-bold leading-tight text-[#003F7D] sm:text-2xl">{item.value}</p>
      <p className={`mt-3 inline-flex rounded-md px-2.5 py-1 text-xs font-medium ${TONE_MAP[item.tone]}`}>
        {item.hint}
      </p>
    </article>
  );
}
