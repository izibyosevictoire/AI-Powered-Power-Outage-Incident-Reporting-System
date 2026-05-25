import { apiRequest } from "./api";

export interface CommunicationItem {
  id: number;
  type: string;
  incident: string;
  recipient: string;
  time: string;
  status: string;
  content?: string;
  recipientTarget?: "SUPERVISOR" | "CUSTOMER" | "BOTH";
  recipients?: string[];
  portalVisible?: boolean;
  incidentReporterEmail?: string;
  incidentReporterName?: string;
}

export interface CommunicationPayload {
  templates: string[];
  history: CommunicationItem[];
  incidentOptions: {
    id: string;
    label: string;
    reporterName: string;
    reporterEmail?: string | null;
    supervisorEmail: string;
  }[];
}

export interface OutagePoint {
  id: string;
  area: string;
  fullLocation?: string;
  district?: string;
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

export interface ClassificationQueueItem {
  id: string;
  text: string;
  predictedType: string;
  effectiveType: string;
  overridden: boolean;
  confidence: number;
  priority: string;
  probableCause: string;
  affectedEstimate: number;
  etaMinutes: number;
  slaBreachRiskPct: number;
}

export interface AiClassificationPayload {
  queue: ClassificationQueueItem[];
  distribution: { name: string; value: number }[];
  modelPerformance: { week: string; precision: number; recall: number }[];
}

export interface PredictivePayload {
  forecastData: { period: string; historical: number | null; predicted: number | null }[];
  riskAreas: { area: string; risk: "High" | "Medium" | "Low"; probability: number; factor: string }[];
  equipmentRisk: { equipment: string; location: string; risk: number; maintenance: string }[];
  summary: { model: string; lastUpdated: string; recordsUsed: number; narrative?: string; recommendations?: string[] };
}

export interface AssistantSummaryPayload {
  summary: string;
  recommendations: string[];
  generatedAt: string;
  recordsUsed: number;
}

export interface AiModelStatusPayload {
  service: string;
  mode: string;
  models: { name: string; sizeBytes: number; modifiedAt: string }[];
  capabilities?: string[];
  generatedAt?: string;
  message?: string;
}

export interface RcaIncidentItem {
  id: string;
  type: string;
  location: string;
  status: string;
  probableCause?: string;
}

export interface RcaTrendItem {
  cause: string;
  count: number;
}

export interface RcaDetailPayload {
  incidentId: string;
  category: string;
  investigationSummary: string;
  contributingFactors: string;
  correctiveAction: string;
  preventiveRecommendation: string;
}

export interface RcaPayload {
  incidents: RcaIncidentItem[];
  trends: RcaTrendItem[];
  detail: RcaDetailPayload;
}

export interface ReportBreakdownItem {
  name: string;
  value: number;
}

export interface ReportKpi {
  title: string;
  value: string;
  hint: string;
  tone: "blue" | "green" | "red" | "orange" | "purple" | "slate";
}

export interface ReportSection {
  title: string;
  summary: string;
  kpis: ReportKpi[];
  byStatus?: ReportBreakdownItem[];
  byPriority?: ReportBreakdownItem[];
  byCategory?: ReportBreakdownItem[];
  byDistrict?: ReportBreakdownItem[];
  byRegion?: ReportBreakdownItem[];
  teamWorkload?: ReportBreakdownItem[];
  records?: Record<string, string | number>[];
  dispatchRecords?: Record<string, string | number>[];
  districtCategoryMatrix?: { district: string; category: string; count: number }[];
  affectedCustomersTotal?: number;
  communicationsTotal?: number;
  communicationsToCustomers?: number;
}

export interface OverallReportsPayload {
  generatedAt: string;
  incidents: ReportSection;
  operations: ReportSection;
  technicians: ReportSection;
  regions: ReportSection;
}

export async function getOverallReportsApi() {
  return apiRequest<OverallReportsPayload>("/api/v1/operations/reports/overall");
}

export async function getCommunicationsApi() {
  return apiRequest<CommunicationPayload>("/api/v1/operations/communications");
}

export async function sendCommunicationApi(payload: {
  incident: string;
  channel: string;
  recipient: string;
  content: string;
  recipientTarget?: "SUPERVISOR" | "CUSTOMER" | "BOTH";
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

export async function getAiClassificationApi() {
  return apiRequest<AiClassificationPayload>("/api/v1/operations/ai/classification");
}

export async function saveClassificationOverrideApi(payload: { incidentId: string; overrideType: string }) {
  return apiRequest<{ message: string }>("/api/v1/operations/ai/classification/override", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getPredictiveApi() {
  return apiRequest<PredictivePayload>("/api/v1/operations/predictive");
}

export async function getAssistantSummaryApi() {
  return apiRequest<AssistantSummaryPayload>("/api/v1/operations/ai/assistant-summary");
}

export async function getAiModelStatusApi() {
  return apiRequest<AiModelStatusPayload>("/api/v1/operations/ai/model-status");
}

export async function getRcaApi(incidentId?: string) {
  const query = incidentId ? `?incidentId=${encodeURIComponent(incidentId)}` : "";
  return apiRequest<RcaPayload>(`/api/v1/operations/rca${query}`);
}
