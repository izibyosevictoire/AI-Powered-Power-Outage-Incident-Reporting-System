import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../app/components/ui/utils";

type ListPaginationProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
};

export function ListPagination({ page, totalPages, totalItems, pageSize, onPageChange, className }: ListPaginationProps) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className={cn("flex flex-col items-center justify-between gap-3 border-t border-blue-100 pt-4 sm:flex-row", className)}>
      <p className="text-[12px] text-gray-500">
        Showing {start}–{end} of {totalItems}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-blue-100 bg-white px-3 py-1.5 text-[12px] font-medium text-[#005BAA] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <span className="rounded-xl bg-[#EAF3FC] px-3 py-1.5 text-[12px] font-semibold text-[#003F7D]">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-blue-100 bg-white px-3 py-1.5 text-[12px] font-medium text-[#005BAA] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
