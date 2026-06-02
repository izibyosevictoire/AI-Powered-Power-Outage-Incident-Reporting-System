import { Link } from "react-router";
import { incidentDetailPath, incidentLabel } from "../../lib/incidentPaths";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  PlusCircle,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ListPagination } from "../common/ListPagination";
import { LandingCard } from "../landing/LandingCard";
import { usePagination } from "../../hooks/usePagination";
import type { DashboardNotification } from "../../lib/dashboardRoleConfig";
import type { Incident, StatCardItem, User, UserRole } from "../../types/app";

type IconTone = "blue" | "orange" | "teal";

const iconToneClass: Record<IconTone, string> = {
  blue: "bg-gradient-to-br from-[#E8F4FD] to-[#D6EBFA] text-[#005BAA]",
  orange: "bg-gradient-to-br from-[#FFF4ED] to-[#FFE8D9] text-[#EA580C]",
  teal: "bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] text-[#059669]",
};

const ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  technician: "Technician",
  supervisor: "Supervisor",
  administrator: "Administrator",
};

const notificationToneClass: Record<DashboardNotification["tone"], string> = {
  info: "border-l-4 border-l-[#005BAA]",
  warning: "border-l-4 border-l-[#EA580C]",
  success: "border-l-4 border-l-[#059669]",
};

function statMeta(item: StatCardItem): { Icon: LucideIcon; tone: IconTone } {
  if (item.tone === "red" || item.tone === "orange") return { Icon: AlertTriangle, tone: "orange" };
  if (item.tone === "green") return { Icon: CheckCircle2, tone: "teal" };
  if (item.tone === "purple") return { Icon: Sparkles, tone: "teal" };
  if (item.title.toLowerCase().includes("progress")) return { Icon: Clock, tone: "blue" };
  return { Icon: FileText, tone: "blue" };
}

function statusPill(value: string) {
  if (value === "Critical" || value === "High") return "bg-[#FFF4ED] text-[#EA580C]";
  if (value === "Resolved" || value === "Closed") return "bg-[#ECFDF5] text-[#059669]";
  if (value === "In Progress") return "bg-[#E8F4FD] text-[#005BAA]";
  return "bg-gray-100 text-gray-700";
}

const quickActionTileClass =
  "flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-2xl border border-blue-100 bg-white p-2 text-center text-[11px] font-semibold leading-tight text-[#005BAA] shadow-[0_4px_16px_rgba(0,63,125,0.06)] transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_8px_24px_rgba(0,63,125,0.1)] sm:min-h-[4rem] sm:text-[12px]";

const quickActionPrimaryClass =
  "flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-2xl border border-[#005BAA]/25 bg-gradient-to-br from-[#EAF3FC] to-white p-2 text-center text-[11px] font-semibold leading-tight text-[#005BAA] shadow-[0_4px_16px_rgba(0,63,125,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,63,125,0.1)] sm:min-h-[4rem] sm:text-[12px]";

export type PersonalDashboardViewProps = {
  user: User;
  summaryLine: string;
  stats: StatCardItem[];
  incidents: Incident[];
  notifications: DashboardNotification[];
  incidentsTitle: string;
  incidentsEmpty: string;
  notificationsTitle: string;
  notificationsEmpty: string;
  quickActions: { label: string; to: string }[];
  loadError: string;
  canReport: boolean;
  onReportClick: () => void;
  lastUpdated?: Date | null;
};

function CompactStatCard({ item }: { item: StatCardItem }) {
  const { Icon, tone } = statMeta(item);
  return (
    <LandingCard className="!p-3 sm:!p-3.5">
      <div className="flex items-center gap-2">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-sm sm:h-9 sm:w-9 ${iconToneClass[tone]}`}
        >
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2} />
        </div>
        <p className="truncate text-[11px] font-medium text-[#005BAA] sm:text-xs">{item.title}</p>
      </div>
      <p className="mt-1.5 text-xl font-bold leading-none text-[#003F7D] sm:mt-2 sm:text-2xl">{item.value}</p>
      <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-gray-500 sm:text-[11px]">{item.hint}</p>
    </LandingCard>
  );
}

function quickActionIcon(path: string): LucideIcon {
  if (path.includes("map")) return MapPin;
  if (path.includes("incident")) return Search;
  if (path.includes("knowledge")) return FileText;
  return FileText;
}

export function PersonalDashboardView({
  user,
  summaryLine,
  stats,
  incidents,
  notifications,
  incidentsTitle,
  incidentsEmpty,
  notificationsTitle,
  notificationsEmpty,
  quickActions,
  loadError,
  canReport,
  onReportClick,
  lastUpdated,
}: PersonalDashboardViewProps) {
  const incidentsPagination = usePagination(incidents, 5);
  const notificationsPagination = usePagination(notifications, 5);

  return (
    <div className="overflow-hidden rounded-2xl border border-blue-100/90 bg-white shadow-[0_4px_24px_rgba(0,63,125,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100/80 bg-gradient-to-r from-[#EAF3FC]/80 to-white px-3 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#005BAA] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white sm:text-[11px]">
            {ROLE_LABELS[user.role]}
          </span>
          <span className="text-[11px] text-gray-500 sm:text-xs">Personal dashboard</span>
        </div>
        {lastUpdated ? (
          <span className="text-[10px] text-gray-400 sm:text-[11px]">
            Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        ) : null}
      </div>

      <div className="border-b border-blue-100/80 px-3 py-3 sm:px-4">
        <p className="text-sm font-medium text-[#003F7D] sm:text-[15px]">{summaryLine}</p>
      </div>

      <div className="grid grid-cols-2 gap-2 border-b border-blue-100/80 p-3 sm:gap-2.5 lg:grid-cols-4 lg:p-4">
        {stats.map((item) => (
          <CompactStatCard key={item.title} item={item} />
        ))}
      </div>

      <div className="border-b border-blue-100/80 p-3 lg:p-4">
        <p className="mb-2 text-xs font-semibold text-[#003F7D]">Quick actions</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {canReport ? (
            <button type="button" onClick={onReportClick} className={quickActionPrimaryClass}>
              <Zap className="h-4 w-4 shrink-0" />
              <span>Report incident</span>
            </button>
          ) : null}
          {quickActions.map((action) => {
            const Icon = quickActionIcon(action.to);
            return (
              <Link key={action.to} to={action.to} className={quickActionTileClass}>
                <Icon className="h-4 w-4 shrink-0" />
                <span>{action.label}</span>
              </Link>
            );
          })}
          {user.role === "customer" && !quickActions.some((a) => a.to === "/map") ? (
            <Link to="/map" className={quickActionTileClass}>
              <MapPin className="h-4 w-4 shrink-0" />
              <span>Outage map</span>
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid gap-3 p-3 lg:grid-cols-[1.4fr_1fr] lg:gap-4 lg:p-4">
        <section className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#003F7D]">{incidentsTitle}</p>
            <Link to="/incidents" className="shrink-0 text-[11px] font-medium text-[#005BAA] hover:text-[#003F7D]">
              View all
            </Link>
          </div>
          {loadError ? <p className="mb-2 text-[11px] font-medium text-red-600">{loadError}</p> : null}
          {incidents.length === 0 ? (
            <LandingCard className="!p-4" hover={false}>
              <p className="text-xs text-gray-600">{incidentsEmpty}</p>
              {canReport ? (
                <button
                  type="button"
                  onClick={onReportClick}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#005BAA] hover:text-[#003F7D]"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Report an incident
                </button>
              ) : null}
            </LandingCard>
          ) : (
            <div className="space-y-2">
              {incidentsPagination.paginatedItems.map((incident) => (
                <Link key={incident.id} to={incidentDetailPath(incident, user.role)} className="block">
                  <LandingCard className="!p-3 transition-all hover:!-translate-y-0.5 sm:!p-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-semibold text-[#003F7D] sm:text-[13px]">{incidentLabel(incident)}</p>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold sm:text-[10px] ${statusPill(incident.priority)}`}
                      >
                        {incident.priority}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold sm:text-[10px] ${statusPill(incident.status)}`}
                      >
                        {incident.status}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-[#005BAA]">{incident.type}</p>
                    <p className="truncate text-[10px] text-gray-500">{incident.location}</p>
                    {user.role !== "customer" ? (
                      <p className="mt-0.5 truncate text-[10px] text-gray-400">
                        {incident.assignedTo === "Unassigned" ? "Needs assignment" : `Assigned: ${incident.assignedTo}`}
                      </p>
                    ) : null}
                  </LandingCard>
                </Link>
              ))}
              <ListPagination
                page={incidentsPagination.page}
                totalPages={incidentsPagination.totalPages}
                totalItems={incidentsPagination.totalItems}
                pageSize={incidentsPagination.pageSize}
                onPageChange={incidentsPagination.setPage}
                className="mt-2"
              />
            </div>
          )}
        </section>

        <section className="min-w-0">
          <p className="mb-2 text-xs font-semibold text-[#003F7D]">{notificationsTitle}</p>
          {notifications.length === 0 ? (
            <LandingCard className="!p-4" hover={false}>
              <Bell className="mb-2 h-4 w-4 text-[#005BAA]" />
              <p className="text-xs leading-snug text-gray-600">{notificationsEmpty}</p>
            </LandingCard>
          ) : (
            <div className="space-y-2">
              {notificationsPagination.paginatedItems.map((item) => (
                <LandingCard
                  key={item.id}
                  className={`!p-3 sm:!p-3.5 ${notificationToneClass[item.tone]}`}
                  hover={false}
                >
                  <p className="text-xs font-semibold text-gray-900">{item.title}</p>
                  <p className="mt-1 text-[10px] leading-snug text-gray-600 sm:text-[11px]">{item.message}</p>
                </LandingCard>
              ))}
              <ListPagination
                page={notificationsPagination.page}
                totalPages={notificationsPagination.totalPages}
                totalItems={notificationsPagination.totalItems}
                pageSize={notificationsPagination.pageSize}
                onPageChange={notificationsPagination.setPage}
                className="mt-2"
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
