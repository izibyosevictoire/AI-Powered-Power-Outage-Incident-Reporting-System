import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../app/components/ui/utils";

type ListPaginationProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
  /** Tighter single-row layout for narrow panels (e.g. map sidebar). */
  compact?: boolean;
};

const navButtonClass =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-white text-[#005BAA] transition hover:bg-[#EAF3FC] disabled:cursor-not-allowed disabled:opacity-40";

export function ListPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  className,
  compact = false,
}: ListPaginationProps) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  if (compact) {
    return (
      <div className={cn(className)}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={navButtonClass}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="text-xs font-semibold tabular-nums leading-tight text-gray-900">
              Page {page} of {totalPages}
            </p>
            <p className="text-[11px] tabular-nums leading-tight text-gray-600">
              {start} - {end} of {totalItems}
            </p>
          </div>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className={navButtonClass}
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-between gap-3 border-t border-gray-100 pt-4 sm:flex-row", className)}>
      <p className="text-[12px] text-gray-500">
        Showing {start} - {end} of {totalItems}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-gray-100 bg-white px-3 py-1.5 text-[12px] font-medium text-[#005BAA] transition hover:bg-[#EAF3FC] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <span className="rounded-xl bg-[#EAF3FC] px-3 py-1.5 text-[12px] font-semibold text-gray-900">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-xl border border-gray-100 bg-white px-3 py-1.5 text-[12px] font-medium text-[#005BAA] transition hover:bg-[#EAF3FC] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
