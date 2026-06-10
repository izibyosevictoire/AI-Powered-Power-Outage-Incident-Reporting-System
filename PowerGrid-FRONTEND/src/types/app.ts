import type { UserRole } from "../lib/roles";

export type { UserRole } from "../lib/roles";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
  mustChangePassword?: boolean;
  permissions?: string[];
}

export interface NavItem {
  path: string;
  label: string;
  roles: UserRole[];
  /** When set, user must have this permission (from Access Control matrix). */
  permission?: string;
}

export interface Incident {
  /** Internal id (UUID) for staff routes and API when needed. */
  id: string;
  /** Per-customer display reference: INC-1, INC-2, ... */
  referenceNumber: string;
  type: string;
  location: string;
  district: string;
  priority: "Critical" | "High" | "Medium" | "Low";
  status: "Reported" | "Verified" | "Assigned" | "In Progress" | "Resolved" | "Closed";
  reportedTime: string;
  assignedTo: string;
  affectedCustomers: number;
  reportedBy: string;
  reporterEmail: string;
  latitude?: number | null;
  longitude?: number | null;
  attachmentUrls?: string[];
  customerConfirmationRequired?: boolean;
  customerConfirmedAt?: string | null;
  customerDeclinedAt?: string | null;
}

export interface StatCardItem {
  title: string;
  value: string;
  hint: string;
  tone: "blue" | "green" | "red" | "orange" | "purple" | "slate";
}
