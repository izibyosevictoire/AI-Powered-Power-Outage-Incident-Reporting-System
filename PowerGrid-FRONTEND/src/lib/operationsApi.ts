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
  hasGpsPin?: boolean;
}

export interface AnalyticsPayload {
  kpis: { title: string; value: string; hint: string; tone: "blue" | "green" | "red" | "orange" | "purple" | "slate" }[];
  incidentVolume: { day: string; reported: number; resolved: number }[];
  incidentTypes: { name: string; value: number }[];
  districtBars: { name: string; value: number }[];
}

export interface KnowledgeArticleSection {
  heading: string;
  body: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  readMinutes: number;
  views: number;
  tags?: string[];
  sections: KnowledgeArticleSection[];
}

export interface KnowledgeFaq {
  id: string;
  q: string;
  a: string;
  category: string;
}

export interface KnowledgeBasePayload {
  intro: string;
  articles: KnowledgeArticle[];
  faqs: KnowledgeFaq[];
  categories: string[];
}

export interface ResourcesPayload {
  technicians: { id: string; name: string; email: string; region: string; address: string }[];
  teams: {
    id: string;
    name: string;
    leadUserId: string;
    leadName: string;
    memberUserIds: string[];
    memberNames: string[];
    baseDistrict: string;
    status: "Available" | "Assigned";
    memberCount: number;
  }[];
  dispatchHistory: { id: string; incident: string; team: string; eta: string; time: string; status: string }[];
  openIncidents: {
    id: string;
    type: string;
    area: string;
    location: string;
    district: string;
    priority: string;
    affectedCustomers: number;
    assignedTo: string;
  }[];
}

export interface DispatchRecommendation {
  incidentId: string;
  incidentDistrict: string;
  incidentLocation: string;
  recommendedTeamId: string;
  recommendedTeamName: string;
  confidenceScore: number;
  etaMinutes: number;
  distanceKm: number;
  reasoning: string;
  model: string;
  alternatives: {
    teamId: string;
    teamName: string;
    baseDistrict: string;
    confidenceScore: number;
    etaMinutes: number;
    distanceKm: number;
    available: boolean;
    memberCount: number;
    reasoning: string;
  }[];
}

export async function getResourcesApi() {
  return apiRequest<ResourcesPayload>("/api/v1/operations/resources");
}

export async function getDispatchRecommendationApi(incidentId: string) {
  const query = new URLSearchParams({ incidentId });
  return apiRequest<DispatchRecommendation>(`/api/v1/operations/resources/recommend?${query}`);
}

export async function createFieldTeamApi(payload: {
  name: string;
  leadUserId: string;
  memberUserIds: string[];
  baseDistrict: string;
}) {
  return apiRequest<ResourcesPayload["teams"][number]>("/api/v1/operations/resources/teams", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateFieldTeamApi(
  teamId: string,
  payload: { name: string; leadUserId: string; memberUserIds: string[]; baseDistrict: string },
) {
  return apiRequest<ResourcesPayload["teams"][number]>(`/api/v1/operations/resources/teams/${teamId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteFieldTeamApi(teamId: string) {
  return apiRequest<{ message: string }>(`/api/v1/operations/resources/teams/${teamId}`, {
    method: "DELETE",
  });
}

export type AssignmentNotificationItem = {
  id: string;
  title: string;
  message: string;
  tone: "warning" | "info" | "success";
  incidentId: string;
  time: string;
};

export async function getAssignmentNotificationsApi() {
  return apiRequest<AssignmentNotificationItem[]>("/api/v1/operations/resources/notifications");
}

export async function getMyTeamsApi() {
  return apiRequest<string[]>("/api/v1/operations/resources/my-teams");
}

export async function dispatchFieldTeamApi(payload: { incidentId: string; teamId: string }) {
  return apiRequest<{
    message: string;
    etaMinutes: number;
    teamName: string;
    incidentId: string;
    notifiedTechnicians?: number;
  }>(
    "/api/v1/operations/resources/dispatch",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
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
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  incidents: ReportSection;
  operations: ReportSection;
  technicians: ReportSection;
  regions: ReportSection;
}

export async function getOverallReportsApi(params?: { startDate?: string; endDate?: string }) {
  const query = new URLSearchParams();
  if (params?.startDate) query.set("startDate", params.startDate);
  if (params?.endDate) query.set("endDate", params.endDate);
  const suffix = query.toString() ? `?${query}` : "";
  return apiRequest<OverallReportsPayload>(`/api/v1/operations/reports/overall${suffix}`);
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

export interface ChatInboxItem {
  contactEmail: string;
  contactName: string;
  contactRole: string;
  lastMessage: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  lastSenderEmail: string;
  unreadCount: number;
}

export interface ChatMessageItem {
  id: string;
  senderEmail: string;
  senderName: string;
  recipientEmail: string;
  recipientName: string;
  content: string;
  incidentReference?: string | null;
  createdAt: string;
  readByRecipient: boolean;
}

export interface ChatInboxPayload {
  inbox: ChatInboxItem[];
  unreadTotal: number;
  currentUser: { email: string; name: string };
}

export async function getChatInboxApi() {
  return apiRequest<ChatInboxPayload>("/api/v1/operations/chat/inbox");
}

export async function getChatThreadApi(withEmail: string) {
  const query = new URLSearchParams({ with: withEmail });
  return apiRequest<{ withEmail: string; messages: ChatMessageItem[] }>(`/api/v1/operations/chat/thread?${query}`);
}

export async function sendChatMessageApi(payload: {
  recipientEmail: string;
  content: string;
  incidentReference?: string;
}) {
  return apiRequest<ChatMessageItem>("/api/v1/operations/chat/send", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function markChatThreadReadApi(withEmail: string) {
  return apiRequest<{ message: string }>("/api/v1/operations/chat/read", {
    method: "POST",
    body: JSON.stringify({ withEmail }),
  });
}

export async function getMessagingContactsApi() {
  return apiRequest<{ id: string; name: string; email: string; role: string }[]>("/api/v1/auth/messaging/contacts");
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

export async function getKnowledgeArticleApi(articleId: string) {
  return apiRequest<KnowledgeArticle>(`/api/v1/operations/knowledge-base/articles/${encodeURIComponent(articleId)}`);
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
