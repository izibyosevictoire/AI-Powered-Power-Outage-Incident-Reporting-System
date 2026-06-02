import { apiRequest } from "./api";
import type { Incident } from "../types/app";

type IncidentApiStatus = "REPORTED" | "VERIFIED" | "ASSIGNED" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
type IncidentApiPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

interface IncidentApiItem {
  id: string;
  referenceNumber: string;
  incidentType: string;
  location: string;
  district: string | null;
  priority: IncidentApiPriority;
  status: IncidentApiStatus;
  occurredAt: string;
  assignedTeam: string | null;
  affectedCustomers: number;
  reporterName: string | null;
  reporterEmail: string | null;
  latitude?: number | null;
  longitude?: number | null;
  attachmentUrls?: string[] | null;
  customerConfirmationRequired?: boolean;
  customerConfirmedAt?: string | null;
  customerDeclinedAt?: string | null;
}

export interface CreateIncidentPayload {
  incidentType: string;
  location: string;
  district: string;
  description: string;
  occurredAt: string;
  affectedCustomers: number;
  reporterName: string;
  reporterEmail: string;
  latitude?: number;
  longitude?: number;
  attachments?: File[];
}

function mapStatus(status: IncidentApiStatus): Incident["status"] {
  if (status === "IN_PROGRESS") return "In Progress";
  if (status === "REPORTED") return "Reported";
  if (status === "VERIFIED") return "Verified";
  if (status === "ASSIGNED") return "Assigned";
  if (status === "RESOLVED") return "Resolved";
  return "Closed";
}

function mapPriority(priority: IncidentApiPriority): Incident["priority"] {
  if (priority === "CRITICAL") return "Critical";
  if (priority === "HIGH") return "High";
  if (priority === "MEDIUM") return "Medium";
  return "Low";
}

function toApiStatus(status: Incident["status"]): IncidentApiStatus {
  if (status === "In Progress") return "IN_PROGRESS";
  if (status === "Reported") return "REPORTED";
  if (status === "Verified") return "VERIFIED";
  if (status === "Assigned") return "ASSIGNED";
  if (status === "Resolved") return "RESOLVED";
  return "CLOSED";
}

function mapIncident(item: IncidentApiItem): Incident {
  return {
    id: String(item.id),
    referenceNumber: item.referenceNumber,
    type: item.incidentType,
    location: item.location,
    district: item.district ?? "N/A",
    priority: mapPriority(item.priority),
    status: mapStatus(item.status),
    reportedTime: new Date(item.occurredAt).toLocaleString(),
    assignedTo: item.assignedTeam ?? "Unassigned",
    affectedCustomers: item.affectedCustomers ?? 0,
    reportedBy: item.reporterName ?? "Anonymous",
    reporterEmail: item.reporterEmail ?? "N/A",
    latitude: item.latitude ?? null,
    longitude: item.longitude ?? null,
    attachmentUrls: item.attachmentUrls ?? [],
    customerConfirmationRequired: item.customerConfirmationRequired ?? false,
    customerConfirmedAt: item.customerConfirmedAt ?? null,
    customerDeclinedAt: item.customerDeclinedAt ?? null,
  };
}

export async function listIncidentsApi(): Promise<Incident[]> {
  const response = await apiRequest<IncidentApiItem[]>("/api/v1/incidents");
  return response.map(mapIncident);
}

export async function getIncidentApi(referenceNumber: string): Promise<Incident> {
  const response = await apiRequest<IncidentApiItem>(`/api/v1/incidents/${referenceNumber}`);
  return mapIncident(response);
}

export async function createIncidentApi(payload: CreateIncidentPayload): Promise<Incident> {
  const formData = new FormData();
  formData.append(
    "payload",
    new Blob(
      [
        JSON.stringify({
          incidentType: payload.incidentType,
          location: payload.location,
          district: payload.district,
          description: payload.description,
          occurredAt: payload.occurredAt,
          affectedCustomers: payload.affectedCustomers,
          reporterName: payload.reporterName,
          reporterEmail: payload.reporterEmail,
          ...(payload.latitude != null && payload.longitude != null
            ? { latitude: payload.latitude, longitude: payload.longitude }
            : {}),
        }),
      ],
      { type: "application/json" },
    ),
  );
  (payload.attachments ?? []).forEach((file) => {
    formData.append("attachments", file);
  });
  const response = await apiRequest<IncidentApiItem>("/api/v1/incidents", {
    method: "POST",
    body: formData,
  });
  return mapIncident(response);
}

export async function updateIncidentStatusApi(referenceNumber: string, status: Incident["status"]): Promise<Incident> {
  const response = await apiRequest<IncidentApiItem>(`/api/v1/incidents/${referenceNumber}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: toApiStatus(status) }),
  });
  return mapIncident(response);
}

export async function assignIncidentTeamApi(referenceNumber: string, teamName: string): Promise<Incident> {
  const response = await apiRequest<IncidentApiItem>(`/api/v1/incidents/${referenceNumber}/assign`, {
    method: "PATCH",
    body: JSON.stringify({ teamName }),
  });
  return mapIncident(response);
}

export async function confirmIncidentResolutionApi(referenceNumber: string): Promise<Incident> {
  const response = await apiRequest<IncidentApiItem>(`/api/v1/incidents/${referenceNumber}/confirm`, {
    method: "PATCH",
  });
  return mapIncident(response);
}

export async function declineIncidentResolutionApi(referenceNumber: string): Promise<Incident> {
  const response = await apiRequest<IncidentApiItem>(`/api/v1/incidents/${referenceNumber}/confirm/decline`, {
    method: "PATCH",
  });
  return mapIncident(response);
}

export async function deleteIncidentAttachmentApi(referenceNumber: string, filename: string): Promise<Incident> {
  const response = await apiRequest<IncidentApiItem>(`/api/v1/incidents/${referenceNumber}/attachments/${encodeURIComponent(filename)}`, {
    method: "DELETE",
  });
  return mapIncident(response);
}
