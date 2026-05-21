export type UserRole =
  | "customer"
  | "staff"
  | "supervisor"
  | "administrator";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  phone?: string;
}

export interface NavItem {
  path: string;
  label: string;
  roles: UserRole[];
}

export interface Incident {
  id: string;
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
  attachmentUrls?: string[];
}

export interface StatCardItem {
  title: string;
  value: string;
  hint: string;
  tone: "blue" | "green" | "red" | "orange" | "purple" | "slate";
}
