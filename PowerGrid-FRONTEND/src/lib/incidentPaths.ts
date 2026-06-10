import type { Incident, UserRole } from "../types/app";

/** Customer-facing incident code (INC-1, INC-2, ...). */
export function incidentLabel(incident: Pick<Incident, "referenceNumber">) {
  return incident.referenceNumber;
}

/** Route/API key: customers use INC-n; staff use internal id when references may collide. */
export function incidentRouteKey(incident: Pick<Incident, "id" | "referenceNumber">, role?: UserRole) {
  return role === "customer" ? incident.referenceNumber : incident.id;
}

export function incidentDetailPath(incident: Pick<Incident, "id" | "referenceNumber">, role?: UserRole) {
  return `/incidents/${incidentRouteKey(incident, role)}`;
}
