import { apiRequest } from "./api";

export interface CommunicationItem {
  id: number;
  type: string;
  incident: string;
  recipient: string;
  time: string;
  status: string;
}

export interface CommunicationPayload {
  templates: string[];
  history: CommunicationItem[];
  incidentOptions: { id: string; label: string }[];
}

export interface OutagePoint {
  id: string;
  area: string;
  severity: "critical" | "high" | "medium";
  customers: number;
  position: [number, number];
}

export interface AnalyticsPayload {
  kpis: { title: string; value: string; hint: string; tone: "blue" | "green" | "red" | "orange" | "purple" | "slate" }[];
  incidentVolume: { day: string; reported: number; resolved: number }[];
  incidentTypes: { name: string; value: number }[];
  districtBars: { name: string; value: number }[];
}

export interface KnowledgeBasePayload {
  articles: { title: string; category: string; views: number }[];
  faqs: { q: string; a: string }[];
  categories: string[];
}

export interface ResourcesPayload {
  teams: { name: string; lead: string; status: string; location: string; workload: number; etaMinutes: number; busy: boolean }[];
  vehicles: { name: string; status: string; location: string; utilization: number }[];
  dispatchHistory: { id: string; incident: string; team: string; eta: string; time: string; status: string }[];
}

export async function getCommunicationsApi() {
  return apiRequest<CommunicationPayload>("/api/v1/operations/communications");
}

export async function sendCommunicationApi(payload: {
  incident: string;
  channel: string;
  recipient: string;
  content: string;
}) {
  return apiRequest<CommunicationItem>("/api/v1/operations/communications/send", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getOutagePointsApi() {
  const rows = await apiRequest<OutagePoint[]>("/api/v1/operations/map/outages");
  return rows.map((row) => ({
    ...row,
    position: [row.position[0], row.position[1]] as [number, number],
  }));
}

export async function getAnalyticsApi() {
  return apiRequest<AnalyticsPayload>("/api/v1/operations/analytics");
}

export async function getKnowledgeBaseApi() {
  return apiRequest<KnowledgeBasePayload>("/api/v1/operations/knowledge-base");
}

export async function getResourcesApi() {
  return apiRequest<ResourcesPayload>("/api/v1/operations/resources");
}
