import type { NavItem, UserRole } from "../types/app";

/** Route -> permission key (must match auth-service permission_grants). */
export const PATH_PERMISSION: Record<string, string> = {
  "/dashboard": "dashboard.view",
  "/report": "incident.create_with_evidence",
  "/incidents": "incident.track",
  "/map": "dashboard.view",
  "/reports": "reports.overall.generate",
  "/analytics": "reports.operational.generate",
  "/predictive": "reports.operational.generate",
  "/resources": "teams.manage",
  "/knowledge": "knowledge.read",
  "/users": "users.manage",
  "/access-control": "roles.permissions.assign",
  "/security-audit": "audit.view",
};

export function pathPermission(pathname: string): string | undefined {
  if (pathname.startsWith("/incidents/")) return PATH_PERMISSION["/incidents"];
  return PATH_PERMISSION[pathname];
}

export function hasPermission(permissions: string[] | undefined, key: string): boolean {
  if (!permissions) return false;
  return permissions.includes(key);
}

export function canAccessPath(permissions: string[] | undefined, pathname: string): boolean {
  const key = pathPermission(pathname);
  if (!key) return true;
  return hasPermission(permissions, key);
}

export function filterNavItems(
  items: NavItem[],
  role: UserRole,
  permissions: string[] | undefined,
): NavItem[] {
  return items.filter((item) => {
    if (!item.roles.includes(role)) return false;
    if (!item.permission) return true;
    return hasPermission(permissions, item.permission);
  });
}

export function firstAllowedPath(role: UserRole, permissions: string[] | undefined): string {
  const allowed = filterNavItems(NAV_ITEMS, role, permissions);
  if (allowed.length > 0) return allowed[0].path;
  return "/settings";
}
