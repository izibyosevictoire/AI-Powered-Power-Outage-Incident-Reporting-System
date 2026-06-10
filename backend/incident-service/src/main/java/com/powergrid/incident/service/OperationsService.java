package com.powergrid.incident.service;

import com.powergrid.incident.model.AiClassificationOverride;
import com.powergrid.incident.model.FieldTeam;
import com.powergrid.incident.model.Incident;
import com.powergrid.incident.repository.AiClassificationOverrideRepository;
import com.powergrid.incident.repository.FieldTeamRepository;
import com.powergrid.incident.repository.IncidentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalTime;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.ConcurrentHashMap;
import java.util.UUID;

@Service
public class OperationsService {
    private static final Logger log = LoggerFactory.getLogger(OperationsService.class);

    private final IncidentRepository incidentRepository;
    private final FieldTeamRepository fieldTeamRepository;
    private final AiClassificationOverrideRepository aiClassificationOverrideRepository;
    private final KnowledgeBaseService knowledgeBaseService;
    private final PermissionCheckService permissionCheckService;
    private final JavaMailSender mailSender;
    private final RestTemplate restTemplate = new RestTemplate();
    private final List<Map<String, Object>> messageHistory = new ArrayList<>();
    private final Map<String, String> classificationOverrides = new ConcurrentHashMap<>();
    private final AtomicLong messageCounter = new AtomicLong(0);
    private final boolean emailEnabled;
    private final String fromEmailAddress;
    private final String fromDisplayName;
    private final String authUsersEndpoint;
    private final String authFieldStaffEndpoint;
    private final boolean aiEnabled;
    private final String aiServiceBaseUrl;

    public OperationsService(
            IncidentRepository incidentRepository,
            FieldTeamRepository fieldTeamRepository,
            AiClassificationOverrideRepository aiClassificationOverrideRepository,
            KnowledgeBaseService knowledgeBaseService,
            PermissionCheckService permissionCheckService,
            JavaMailSender mailSender,
            @Value("${app.notifications.email.enabled:false}") boolean emailEnabled,
            @Value("${app.notifications.email.from:}") String fromEmailAddress,
            @Value("${app.notifications.email.from-name:PowerGrid}") String fromDisplayName,
            @Value("${app.auth.users-endpoint:http://localhost:8080/api/v1/auth/users}") String authUsersEndpoint,
            @Value("${app.auth.field-staff-endpoint:http://localhost:8080/api/v1/auth/field-staff}") String authFieldStaffEndpoint,
            @Value("${app.ai.enabled:true}") boolean aiEnabled,
            @Value("${app.ai.base-url:http://localhost:8090}") String aiServiceBaseUrl
    ) {
        this.incidentRepository = incidentRepository;
        this.fieldTeamRepository = fieldTeamRepository;
        this.aiClassificationOverrideRepository = aiClassificationOverrideRepository;
        this.knowledgeBaseService = knowledgeBaseService;
        this.permissionCheckService = permissionCheckService;
        this.mailSender = mailSender;
        this.emailEnabled = emailEnabled;
        this.fromEmailAddress = fromEmailAddress == null ? "" : fromEmailAddress.trim();
        this.fromDisplayName = fromDisplayName == null ? "PowerGrid" : fromDisplayName.trim();
        this.authUsersEndpoint = authUsersEndpoint;
        this.authFieldStaffEndpoint = authFieldStaffEndpoint;
        this.aiEnabled = aiEnabled;
        this.aiServiceBaseUrl = aiServiceBaseUrl == null ? "" : aiServiceBaseUrl.trim();
    }

    @PostConstruct
    void logEmailStartupConfiguration() {
        String senderIdentity = fromDisplayName + " <" + fromEmailAddress + ">";
        log.info("Email notifications initialized: enabled={}, sender={}", emailEnabled, senderIdentity);
        classificationOverrides.clear();
        for (AiClassificationOverride row : aiClassificationOverrideRepository.findAll()) {
            classificationOverrides.put(row.getIncidentReference(), row.getOverrideType());
        }
        log.info("AI classification overrides loaded: {}", classificationOverrides.size());
    }

    public Map<String, Object> getCommunicationsData() {
        List<Incident> incidents = incidentRepository.findAll().stream()
                .sorted(Comparator.comparing(Incident::getReferenceNumber).reversed())
                .toList();
        List<Map<String, String>> registeredUsers = listRegisteredUsers();

        List<String> templates = List.of(
                "Your incident {INCIDENT_ID} has been received. Estimated restoration: {ETA}",
                "Our field team has been dispatched to your location. ETA: {ETA}",
                "Power has been restored in your area. Thank you for your patience."
        );

        List<Map<String, Object>> incidentOptions = incidents.stream()
                .limit(15)
                .map(item -> {
                    String customerEmail = resolveCustomerEmail(item, registeredUsers);
                    String supervisorEmail = resolveSupervisorEmail(item, registeredUsers);
                    Map<String, Object> option = new LinkedHashMap<>();
                    option.put("id", item.getReferenceNumber());
                    option.put("label", item.getReferenceNumber() + " - " + item.getIncidentType());
                    option.put("reporterName", item.getReporterName() == null || item.getReporterName().isBlank() ? "Incident Reporter" : item.getReporterName());
                    option.put("reporterEmail", customerEmail);
                    option.put("supervisorEmail", supervisorEmail);
                    return option;
                })
                .toList();

        Map<String, Object> response = new HashMap<>();
        response.put("templates", templates);
        response.put("history", messageHistory);
        response.put("incidentOptions", incidentOptions);
        return response;
    }

    public Map<String, Object> sendMessage(Map<String, String> request) {
        long id = messageCounter.incrementAndGet();
        String channel = request.getOrDefault("channel", "Email");
        String incidentReference = request.getOrDefault("incident", "N/A").trim();
        String recipientTarget = normalizeRecipientTarget(request.get("recipientTarget"));
        String content = request.getOrDefault("content", "");
        String now = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"));

        Incident incident = resolveIncidentByKey(incidentReference);

        List<Map<String, String>> registeredUsers = listRegisteredUsers();
        List<String> recipients = resolveRecipientEmails(recipientTarget, incident, registeredUsers);
        String recipient = resolveRecipientLabel(recipientTarget, incident);
        boolean portalVisible = "CUSTOMER".equals(recipientTarget) || "BOTH".equals(recipientTarget);
        String status = sendEmailUpdate(incident, recipients, recipientTarget, content);

        Map<String, Object> message = new LinkedHashMap<>();
        message.put("id", id);
        message.put("type", channel);
        message.put("incident", incidentReference);
        message.put("recipient", recipient);
        message.put("time", now);
        message.put("status", status);
        message.put("content", content);
        message.put("recipientTarget", recipientTarget);
        message.put("recipients", recipients);
        message.put("portalVisible", portalVisible);
        message.put("incidentReporterEmail", resolveCustomerEmail(incident, registeredUsers));
        message.put("incidentReporterName", incident.getReporterName());
        messageHistory.add(0, message);

        return message;
    }

    public List<Map<String, Object>> getOutageMapData() {
        return incidentRepository.findAll().stream()
                .filter(incident -> incident.getStatus() != com.powergrid.incident.model.IncidentStatus.RESOLVED
                        && incident.getStatus() != com.powergrid.incident.model.IncidentStatus.CLOSED)
                .map(this::mapOutagePoint)
                .toList();
    }

    public Map<String, Object> getAnalyticsData() {
        List<Incident> incidents = incidentRepository.findAll();
        long total = incidents.size();
        long resolved = incidents.stream().filter(i -> "RESOLVED".equals(i.getStatus().name()) || "CLOSED".equals(i.getStatus().name())).count();
        long open = total - resolved;
        long highPriority = incidents.stream().filter(i -> "HIGH".equals(i.getPriority().name()) || "CRITICAL".equals(i.getPriority().name())).count();

        List<Map<String, Object>> kpis = List.of(
                stat("Total Incidents", String.valueOf(total), "Live records from backend", "green"),
                stat("Open Incidents", String.valueOf(open), "Pending restoration tasks", "orange"),
                stat("Resolved Incidents", String.valueOf(resolved), "Closed lifecycle events", "blue"),
                stat("High Priority", String.valueOf(highPriority), "Critical + High severity", "red")
        );

        Map<String, Integer> byType = new HashMap<>();
        Map<String, Integer> byDistrict = new HashMap<>();
        for (Incident incident : incidents) {
            byType.merge(incident.getIncidentType(), 1, Integer::sum);
            byDistrict.merge(incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict(), 1, Integer::sum);
        }

        List<Map<String, Object>> typeDistribution = byType.entrySet().stream()
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("value", entry.getValue());
                    return row;
                })
                .toList();

        List<Map<String, Object>> districtBars = byDistrict.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("value", entry.getValue());
                    return row;
                })
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("kpis", kpis);
        response.put("incidentTypes", typeDistribution);
        response.put("districtBars", districtBars);
        response.put("incidentVolume", mockVolumeTrend(total));
        return response;
    }

    public Map<String, Object> getOverallReportsData(
            String startDate,
            String endDate,
            String requesterEmail,
            String requesterRole
    ) {
        List<Incident> incidents = incidentRepository.findAll();
        DateRange range = parseDateRange(startDate, endDate);
        List<Incident> filteredIncidents = incidents.stream()
                .filter(incident -> isWithinRange(incident, range))
                .toList();
        List<Map<String, String>> technicians = listFieldStaff(requesterEmail, requesterRole);
        Map<String, FieldTeam> teamsByName = indexTeamsByName(fieldTeamRepository.findAll());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("generatedAt", OffsetDateTime.now(ZoneOffset.UTC).toString());
        response.put("dateRange", Map.of(
                "startDate", range.start().toString(),
                "endDate", range.end().toString()
        ));
        response.put("incidents", buildIncidentsReportSection(filteredIncidents));
        response.put("operations", buildOperationsReportSection(filteredIncidents));
        response.put("technicians", buildTechniciansReportSection(filteredIncidents, technicians, teamsByName));
        response.put("regions", buildRegionsReportSection(filteredIncidents));
        return response;
    }

    private DateRange parseDateRange(String startDate, String endDate) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate defaultStart = today.minusDays(29);
        LocalDate parsedStart = parseDate(startDate, defaultStart, "startDate");
        LocalDate parsedEnd = parseDate(endDate, today, "endDate");
        if (parsedEnd.isBefore(parsedStart)) {
            throw new IllegalArgumentException("endDate must be on or after startDate.");
        }
        return new DateRange(parsedStart, parsedEnd);
    }

    private LocalDate parseDate(String raw, LocalDate fallback, String fieldName) {
        if (raw == null || raw.isBlank()) return fallback;
        try {
            return LocalDate.parse(raw.trim());
        } catch (Exception ex) {
            throw new IllegalArgumentException(fieldName + " must use yyyy-MM-dd format.");
        }
    }

    private boolean isWithinRange(Incident incident, DateRange range) {
        if (incident.getOccurredAt() == null) return false;
        LocalDate occurredDate = incident.getOccurredAt().atZoneSameInstant(ZoneOffset.UTC).toLocalDate();
        return !occurredDate.isBefore(range.start()) && !occurredDate.isAfter(range.end());
    }

    private record DateRange(LocalDate start, LocalDate end) {}

    private Map<String, Object> buildIncidentsReportSection(List<Incident> incidents) {
        long total = incidents.size();
        long resolved = incidents.stream()
                .filter(i -> "RESOLVED".equals(i.getStatus().name()) || "CLOSED".equals(i.getStatus().name()))
                .count();
        long open = total - resolved;
        long highPriority = incidents.stream()
                .filter(i -> "HIGH".equals(i.getPriority().name()) || "CRITICAL".equals(i.getPriority().name()))
                .count();
        int affectedTotal = incidents.stream()
                .mapToInt(i -> i.getAffectedCustomers() == null ? 0 : i.getAffectedCustomers())
                .sum();

        List<Map<String, Object>> kpis = List.of(
                stat("Total Reported", String.valueOf(total), "All incident records", "blue"),
                stat("Open Incidents", String.valueOf(open), "Awaiting resolution", "orange"),
                stat("Resolved / Closed", String.valueOf(resolved), "Completed lifecycle", "green"),
                stat("High Priority", String.valueOf(highPriority), "Critical + High severity", "red")
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("title", "Incidents Report");
        response.put("summary", "Overview of all reported incidents, status distribution, and recent activity.");
        response.put("kpis", kpis);
        response.put("byStatus", aggregateIncidentsByField(incidents, incident -> toTitleCase(incident.getStatus().name())));
        response.put("byPriority", aggregateIncidentsByField(incidents, incident -> toTitleCase(incident.getPriority().name())));
        response.put("byCategory", aggregateIncidentsByField(incidents, Incident::getIncidentType));
        response.put("byDistrict", aggregateIncidentsByField(incidents, incident ->
                incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict()));
        response.put("affectedCustomersTotal", affectedTotal);
        response.put("records", incidents.stream()
                .sorted(Comparator.comparing(Incident::getReferenceNumber).reversed())
                .limit(50)
                .map(this::mapIncidentReportRow)
                .toList());
        return response;
    }

    private Map<String, Object> buildOperationsReportSection(List<Incident> incidents) {
        long assigned = incidents.stream()
                .filter(i -> i.getAssignedTeam() != null && !i.getAssignedTeam().isBlank() && !"Unassigned".equalsIgnoreCase(i.getAssignedTeam()))
                .count();
        long unassigned = incidents.size() - assigned;
        long inProgress = incidents.stream().filter(i -> "IN_PROGRESS".equals(i.getStatus().name())).count();
        long communicationsSent = messageHistory.size();
        long customerUpdates = messageHistory.stream().filter(entry -> Boolean.TRUE.equals(entry.get("portalVisible"))).count();

        List<Map<String, Object>> kpis = List.of(
                stat("Active Assignments", String.valueOf(assigned), "Incidents with assigned teams", "blue"),
                stat("Unassigned Queue", String.valueOf(unassigned), "Pending team allocation", "orange"),
                stat("In Progress", String.valueOf(inProgress), "Field response underway", "purple"),
                stat("Communications Sent", String.valueOf(communicationsSent), "Operational updates delivered", "green")
        );

        Map<String, Long> teamCounts = new LinkedHashMap<>();
        for (Incident incident : incidents) {
            String team = incident.getAssignedTeam() == null || incident.getAssignedTeam().isBlank()
                    ? "Unassigned"
                    : incident.getAssignedTeam().trim();
            teamCounts.merge(team, 1L, Long::sum);
        }
        List<Map<String, Object>> teamWorkload = teamCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("value", entry.getValue());
                    return row;
                })
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("title", "Operations Report");
        response.put("summary", "Dispatch workload, assignment pipeline, and communication activity.");
        response.put("kpis", kpis);
        response.put("teamWorkload", teamWorkload);
        response.put("byStatus", aggregateIncidentsByField(incidents, incident -> toTitleCase(incident.getStatus().name())));
        response.put("communicationsToCustomers", customerUpdates);
        response.put("communicationsTotal", communicationsSent);
        response.put("dispatchRecords", incidents.stream()
                .filter(i -> i.getAssignedTeam() != null && !i.getAssignedTeam().isBlank() && !"Unassigned".equalsIgnoreCase(i.getAssignedTeam()))
                .sorted(Comparator.comparing(Incident::getReferenceNumber).reversed())
                .limit(30)
                .map(incident -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("incident", incident.getReferenceNumber());
                    row.put("team", incident.getAssignedTeam());
                    row.put("status", toTitleCase(incident.getStatus().name()));
                    row.put("priority", toTitleCase(incident.getPriority().name()));
                    row.put("district", incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict());
                    return row;
                })
                .toList());
        return response;
    }

    private Map<String, Object> buildTechniciansReportSection(
            List<Incident> incidents,
            List<Map<String, String>> technicians,
            Map<String, FieldTeam> teamsByName
    ) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Map<String, String> technician : technicians) {
            String userId = technician.getOrDefault("id", "").trim();
            String name = technician.getOrDefault("name", "").trim();
            String email = technician.getOrDefault("email", "").trim();
            if (name.isBlank()) continue;

            List<Incident> assignedIncidents = incidents.stream()
                    .filter(incident -> isIncidentAssignedToTechnicianUser(incident, userId, teamsByName))
                    .toList();
            long resolved = assignedIncidents.stream()
                    .filter(i -> "RESOLVED".equals(i.getStatus().name()) || "CLOSED".equals(i.getStatus().name()))
                    .count();
            long active = assignedIncidents.size() - resolved;

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("name", name);
            row.put("email", email);
            row.put("department", technician.getOrDefault("department", "N/A"));
            row.put("region", technician.getOrDefault("region", "N/A"));
            row.put("assignedIncidents", assignedIncidents.size());
            row.put("activeIncidents", active);
            row.put("resolvedIncidents", resolved);
            row.put("completionRate", assignedIncidents.isEmpty()
                    ? 0
                    : Math.round((resolved * 100.0) / assignedIncidents.size()));
            rows.add(row);
        }
        rows.sort(Comparator.comparingInt(row -> -((Number) row.get("assignedIncidents")).intValue()));

        long totalTechnicians = technicians.size();
        long techniciansWithAssignments = rows.stream().filter(row -> ((Number) row.get("assignedIncidents")).intValue() > 0).count();

        List<Map<String, Object>> kpis = List.of(
                stat("Technicians", String.valueOf(totalTechnicians), "Registered field staff", "blue"),
                stat("With Assignments", String.valueOf(techniciansWithAssignments), "Technicians handling incidents", "green"),
                stat("Total Assignments", String.valueOf(rows.stream().mapToInt(r -> ((Number) r.get("assignedIncidents")).intValue()).sum()), "Incidents linked to technicians", "purple"),
                stat("Avg Completion", averageCompletionRate(rows) + "%", "Resolved vs assigned ratio", "orange")
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("title", "Technicians Report");
        response.put("summary", "Technician workload, assignment volume, and completion performance.");
        response.put("kpis", kpis);
        response.put("records", rows);
        return response;
    }

    private Map<String, Object> buildRegionsReportSection(List<Incident> incidents) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("title", "Regions & Categories Report");
        response.put("summary", "Geographic distribution and incident category breakdown by district.");
        response.put("kpis", List.of(
                stat("Districts Covered", String.valueOf(countDistinctDistricts(incidents)), "Unique districts with incidents", "blue"),
                stat("Categories", String.valueOf(countDistinctCategories(incidents)), "Distinct incident types", "green"),
                stat("Top District", topDistrictName(incidents), "Highest incident volume", "orange"),
                stat("Top Category", topCategoryName(incidents), "Most frequent incident type", "purple")
        ));
        response.put("byDistrict", aggregateIncidentsByField(incidents, incident ->
                incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict()));
        response.put("byCategory", aggregateIncidentsByField(incidents, Incident::getIncidentType));
        response.put("byRegion", aggregateIncidentsByField(incidents, incident -> extractRegion(incident.getLocation())));
        response.put("districtCategoryMatrix", buildDistrictCategoryMatrix(incidents));
        return response;
    }

    private List<Map<String, Object>> aggregateIncidentsByField(List<Incident> incidents, java.util.function.Function<Incident, String> extractor) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (Incident incident : incidents) {
            String key = extractor.apply(incident);
            if (key == null || key.isBlank()) key = "Unknown";
            counts.merge(key, 1, Integer::sum);
        }
        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("value", entry.getValue());
                    return row;
                })
                .toList();
    }

    private Map<String, Object> mapIncidentReportRow(Incident incident) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", incident.getReferenceNumber());
        row.put("type", incident.getIncidentType());
        row.put("status", toTitleCase(incident.getStatus().name()));
        row.put("priority", toTitleCase(incident.getPriority().name()));
        row.put("district", incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict());
        row.put("assignedTo", incident.getAssignedTeam() == null || incident.getAssignedTeam().isBlank() ? "Unassigned" : incident.getAssignedTeam());
        row.put("affectedCustomers", incident.getAffectedCustomers() == null ? 0 : incident.getAffectedCustomers());
        row.put("reportedAt", incident.getOccurredAt() == null ? "" : incident.getOccurredAt().toString());
        row.put("reporter", incident.getReporterName() == null ? "N/A" : incident.getReporterName());
        return row;
    }

    private Map<String, FieldTeam> indexTeamsByName(List<FieldTeam> teams) {
        Map<String, FieldTeam> indexed = new LinkedHashMap<>();
        for (FieldTeam team : teams) {
            if (team.getName() == null || team.getName().isBlank()) continue;
            indexed.put(team.getName().trim().toLowerCase(Locale.ROOT), team);
        }
        return indexed;
    }

    private boolean isIncidentAssignedToTechnicianUser(
            Incident incident,
            String technicianUserId,
            Map<String, FieldTeam> teamsByName
    ) {
        if (technicianUserId == null || technicianUserId.isBlank()) return false;
        String assignedTeamName = incident.getAssignedTeam() == null ? "" : incident.getAssignedTeam().trim();
        if (assignedTeamName.isBlank() || "Unassigned".equalsIgnoreCase(assignedTeamName)) return false;
        FieldTeam team = teamsByName.get(assignedTeamName.toLowerCase(Locale.ROOT));
        if (team == null) return false;
        return memberIdsOfTeam(team).contains(technicianUserId);
    }

    private Set<String> memberIdsOfTeam(FieldTeam team) {
        Set<String> ids = new LinkedHashSet<>(team.getMemberUserIds());
        if (team.getLeadUserId() != null && !team.getLeadUserId().isBlank()) {
            ids.add(team.getLeadUserId().trim());
        }
        return ids;
    }

    private List<Map<String, String>> listFieldStaff(String requesterEmail, String requesterRole) {
        try {
            HttpHeaders headers = new HttpHeaders();
            if (requesterEmail != null && !requesterEmail.isBlank()) {
                headers.set("X-User-Email", requesterEmail);
            }
            if (requesterRole != null && !requesterRole.isBlank()) {
                headers.set("X-User-Role", requesterRole);
            }
            ResponseEntity<List<Map<String, String>>> response = restTemplate.exchange(
                    authFieldStaffEndpoint,
                    HttpMethod.GET,
                    new HttpEntity<>(headers),
                    new ParameterizedTypeReference<>() {
                    }
            );
            List<Map<String, String>> body = response.getBody();
            return body == null ? List.of() : body;
        } catch (Exception ex) {
            log.warn("Failed to load field staff for overall reports: {}", ex.getMessage());
            return List.of();
        }
    }

    private long averageCompletionRate(List<Map<String, Object>> rows) {
        if (rows.isEmpty()) return 0;
        double total = 0;
        int counted = 0;
        for (Map<String, Object> row : rows) {
            int assigned = ((Number) row.get("assignedIncidents")).intValue();
            if (assigned == 0) continue;
            total += ((Number) row.get("completionRate")).doubleValue();
            counted++;
        }
        return counted == 0 ? 0 : Math.round(total / counted);
    }

    private long countDistinctDistricts(List<Incident> incidents) {
        return incidents.stream()
                .map(i -> i.getDistrict() == null || i.getDistrict().isBlank() ? "Unknown" : i.getDistrict().trim())
                .distinct()
                .count();
    }

    private long countDistinctCategories(List<Incident> incidents) {
        return incidents.stream()
                .map(Incident::getIncidentType)
                .filter(type -> type != null && !type.isBlank())
                .distinct()
                .count();
    }

    private String topDistrictName(List<Incident> incidents) {
        return aggregateIncidentsByField(incidents, incident ->
                incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict())
                .stream()
                .findFirst()
                .map(row -> String.valueOf(row.get("name")))
                .orElse("N/A");
    }

    private String topCategoryName(List<Incident> incidents) {
        return aggregateIncidentsByField(incidents, Incident::getIncidentType)
                .stream()
                .findFirst()
                .map(row -> String.valueOf(row.get("name")))
                .orElse("N/A");
    }

    private String extractRegion(String location) {
        if (location == null || location.isBlank()) return "Unknown";
        String[] parts = location.split(",");
        return parts[0].trim().isBlank() ? "Unknown" : parts[0].trim();
    }

    private List<Map<String, Object>> buildDistrictCategoryMatrix(List<Incident> incidents) {
        Map<String, Integer> matrix = new LinkedHashMap<>();
        for (Incident incident : incidents) {
            String district = incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict().trim();
            String category = incident.getIncidentType() == null || incident.getIncidentType().isBlank() ? "Unknown" : incident.getIncidentType().trim();
            matrix.merge(district + " | " + category, 1, Integer::sum);
        }
        return matrix.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(25)
                .map(entry -> {
                    String[] parts = entry.getKey().split("\\|", 2);
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("district", parts[0].trim());
                    row.put("category", parts.length > 1 ? parts[1].trim() : "Unknown");
                    row.put("count", entry.getValue());
                    return row;
                })
                .toList();
    }

    public void requirePermission(String requesterEmail, String permissionKey, String deniedMessage) {
        permissionCheckService.requirePermission(requesterEmail, permissionKey, deniedMessage);
    }

    /** @deprecated Use {@link #requirePermission(String, String, String)} */
    public void ensureAdministrator(String requesterEmail, String requesterRole) {
        requirePermission(
                requesterEmail,
                "reports.overall.generate",
                "Forbidden: this feature requires the Generate Overall Reports permission."
        );
    }

    private boolean isAdministratorRole(String role) {
        if (role == null || role.isBlank()) {
            return false;
        }
        String normalized = role.trim().toLowerCase(Locale.ROOT);
        return normalized.equals("administrator")
                || normalized.equals("admin")
                || normalized.equals("manager");
    }

    public Map<String, Object> getKnowledgeBaseData() {
        return knowledgeBaseService.getKnowledgeBase();
    }

    public Map<String, Object> getKnowledgeBaseArticle(String articleId) {
        return knowledgeBaseService.getArticle(articleId);
    }

    public Map<String, Object> getResourceDispatchData() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("teams", List.of(
                team("Team Alpha", "John Kalisa", "On Site", "Kimironko", 92, 0),
                team("Team Beta", "Mary Uwase", "En Route", "Remera", 78, 12),
                team("Team Gamma", "Peter Nkusi", "On Site", "Musanze", 88, 0),
                team("Team Delta", "Sarah Mukamana", "Available", "Kigali Base", 36, 18),
                team("Team Epsilon", "Eric Niyonzima", "Available", "Nyagatare", 44, 26)
        ));
        response.put("vehicles", List.of(
                vehicle("Utility Truck 001", "In Use", "Kimironko", 91),
                vehicle("Utility Truck 004", "Available", "Kigali Base", 59),
                vehicle("Utility Truck 005", "Maintenance", "Workshop", 34),
                vehicle("Crane Vehicle 001", "Available", "Kigali Base", 61),
                vehicle("Response Van 007", "Available", "Nyagatare", 48)
        ));
        response.put("dispatchHistory", List.of(
                dispatch("DSP-1123", "INC-2024-0031", "Team Beta", "12 min", "08:14", "Confirmed"),
                dispatch("DSP-1122", "INC-2024-0030", "Team Gamma", "On Site", "07:52", "In Progress")
        ));
        return response;
    }

    public Map<String, Object> getAiClassificationData() {
        List<Incident> incidents = incidentRepository.findAll().stream()
                .sorted(Comparator.comparing(Incident::getOccurredAt).reversed())
                .limit(12)
                .toList();
        if (aiEnabled) {
            Map<String, Object> external = fetchAiClassification(incidents);
            if (external != null && !external.isEmpty()) {
                return external;
            }
        }

        List<Map<String, Object>> queue = incidents.stream()
                .map(this::mapClassificationIncident)
                .toList();

        Map<String, Integer> byType = new HashMap<>();
        for (Map<String, Object> item : queue) {
            String predictedType = String.valueOf(item.getOrDefault("effectiveType", item.get("predictedType")));
            byType.merge(predictedType, 1, Integer::sum);
        }

        List<Map<String, Object>> distribution = byType.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("value", entry.getValue());
                    return row;
                })
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("queue", queue);
        response.put("distribution", distribution);
        response.put("modelPerformance", classificationPerformance(queue.size()));
        return response;
    }

    public Map<String, Object> saveClassificationOverride(Map<String, String> payload) {
        String incidentId = payload.getOrDefault("incidentId", "").trim();
        String overrideType = payload.getOrDefault("overrideType", "").trim();
        if (incidentId.isBlank()) {
            throw new IllegalArgumentException("incidentId is required.");
        }
        if (overrideType.isBlank()) {
            classificationOverrides.remove(incidentId);
            aiClassificationOverrideRepository.deleteByIncidentReference(incidentId);
            return Map.of("message", "Classification override cleared.");
        }
        classificationOverrides.put(incidentId, overrideType);
        AiClassificationOverride row = aiClassificationOverrideRepository.findByIncidentReference(incidentId).orElseGet(AiClassificationOverride::new);
        row.setIncidentReference(incidentId);
        row.setOverrideType(overrideType);
        aiClassificationOverrideRepository.save(row);
        return Map.of("message", "Classification override saved.");
    }

    public Map<String, Object> getPredictiveAnalyticsData() {
        List<Incident> incidents = incidentRepository.findAll();
        if (aiEnabled) {
            Map<String, Object> external = fetchAiPredictive(incidents);
            if (external != null && !external.isEmpty()) {
                return external;
            }
        }
        List<Map<String, Object>> forecast = buildOutageForecast(incidents);
        List<Map<String, Object>> riskAreas = buildRiskAreas(incidents);
        List<Map<String, Object>> equipmentRisk = buildEquipmentRisk(incidents);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("forecastData", forecast);
        response.put("riskAreas", riskAreas);
        response.put("equipmentRisk", equipmentRisk);
        response.put("summary", Map.of(
                "model", "PowerGrid Heuristic Predictor v1",
                "lastUpdated", java.time.OffsetDateTime.now().toString(),
                "recordsUsed", incidents.size(),
                "narrative", "Predictive analytics currently running on internal heuristic intelligence.",
                "recommendations", List.of(
                        "Prioritize dispatch on districts with repeated high-priority incidents.",
                        "Increase preventive maintenance on assets with elevated risk scores.",
                        "Expand customer notifications for regions with outage probability above 70%."
                )
        ));
        return response;
    }

    public Map<String, Object> getAiAssistantSummary() {
        List<Incident> incidents = incidentRepository.findAll().stream()
                .sorted(Comparator.comparing(Incident::getOccurredAt).reversed())
                .limit(30)
                .toList();
        if (aiEnabled) {
            Map<String, Object> external = fetchAiAssistantSummary(incidents);
            if (external != null && !external.isEmpty()) {
                return external;
            }
        }
        long critical = incidents.stream().filter(i -> "CRITICAL".equals(i.getPriority().name())).count();
        long high = incidents.stream().filter(i -> "HIGH".equals(i.getPriority().name())).count();
        int avgEta = incidents.isEmpty() ? 0 : (int) incidents.stream().mapToInt(this::estimateEtaMinutes).average().orElse(0);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("summary", "Current operational view: " + critical + " critical and " + high + " high-priority incidents. Estimated average restoration ETA is " + avgEta + " minutes.");
        response.put("recommendations", List.of(
                "Dispatch surge teams to highest-risk districts first.",
                "Proactively communicate restoration ETAs to affected customers.",
                "Escalate transformer-related incidents for preventive inspection."
        ));
        response.put("generatedAt", java.time.OffsetDateTime.now().toString());
        response.put("recordsUsed", incidents.size());
        return response;
    }

    public Map<String, Object> getAiModelStatus() {
        if (aiEnabled) {
            Map<String, Object> external = fetchAiModelStatus();
            if (external != null && !external.isEmpty()) {
                return external;
            }
        }
        Map<String, Object> fallback = new LinkedHashMap<>();
        fallback.put("service", "ai-service");
        fallback.put("mode", "fallback");
        fallback.put("models", List.of());
        fallback.put("message", "AI service unavailable; incident-service heuristics are active.");
        return fallback;
    }

    public Map<String, Object> getRootCauseAnalysisData(String incidentId) {
        List<Incident> incidents = incidentRepository.findAll().stream()
                .sorted(Comparator.comparing(Incident::getOccurredAt).reversed())
                .limit(40)
                .toList();
        if (aiEnabled) {
            Map<String, Object> external = fetchAiRca(incidents, incidentId);
            if (external != null && !external.isEmpty()) {
                return external;
            }
        }
        return buildRootCauseFallback(incidents, incidentId);
    }

    private Map<String, Object> buildRootCauseFallback(List<Incident> incidents, String incidentId) {
        List<Map<String, Object>> incidentRows = incidents.stream()
                .map(incident -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", incident.getReferenceNumber());
                    row.put("type", incident.getIncidentType());
                    row.put("location", incident.getDistrict() == null ? "Unknown" : incident.getDistrict());
                    row.put("status", toTitleCase(incident.getStatus().name()));
                    row.put("probableCause", probableCause(incident));
                    return row;
                })
                .toList();

        Map<String, Integer> causeCounts = new HashMap<>();
        for (Map<String, Object> row : incidentRows) {
            String cause = String.valueOf(row.get("probableCause"));
            causeCounts.merge(cause, 1, Integer::sum);
        }
        List<Map<String, Object>> trends = causeCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(entry -> {
                    Map<String, Object> trendRow = new LinkedHashMap<>();
                    trendRow.put("cause", entry.getKey());
                    trendRow.put("count", entry.getValue());
                    return trendRow;
                })
                .toList();

        String selectedId = incidentId == null || incidentId.isBlank()
                ? (incidentRows.isEmpty() ? "" : String.valueOf(incidentRows.get(0).get("id")))
                : incidentId;
        Incident selected = incidents.stream()
                .filter(i -> i.getReferenceNumber().equals(selectedId))
                .findFirst()
                .orElse(incidents.isEmpty() ? null : incidents.get(0));

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("incidentId", selectedId);
        if (selected != null) {
            String cause = probableCause(selected);
            detail.put("category", cause);
            detail.put("investigationSummary", "Incident " + selected.getReferenceNumber() + " requires structured RCA for " + cause + ".");
            detail.put("contributingFactors", "District " + (selected.getDistrict() == null ? "Unknown" : selected.getDistrict()) + ", priority " + selected.getPriority().name());
            detail.put("correctiveAction", "Validate field findings and execute restoration workflow for " + selected.getIncidentType() + ".");
            detail.put("preventiveRecommendation", "Add preventive checks for recurring " + cause.toLowerCase(Locale.ROOT) + " patterns.");
        } else {
            detail.put("category", "Operational");
            detail.put("investigationSummary", "No incidents available for root cause analysis.");
            detail.put("contributingFactors", "");
            detail.put("correctiveAction", "");
            detail.put("preventiveRecommendation", "");
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("incidents", incidentRows);
        response.put("trends", trends);
        response.put("detail", detail);
        return response;
    }

    private Map<String, Object> mapOutagePoint(Incident incident) {
        double[] coordinates = resolveCoordinates(incident);
        String severity = switch (incident.getPriority().name()) {
            case "CRITICAL" -> "critical";
            case "HIGH" -> "high";
            default -> "medium";
        };
        String fullLocation = incident.getLocation() == null ? "" : incident.getLocation().trim();
        String district = incident.getDistrict() == null ? "" : incident.getDistrict().trim();
        String areaLabel = !district.isBlank() ? district : deriveMapAreaLabel(fullLocation);

        Map<String, Object> point = new LinkedHashMap<>();
        point.put("id", incident.getReferenceNumber());
        point.put("area", areaLabel);
        point.put("district", district);
        point.put("fullLocation", fullLocation);
        point.put("severity", severity);
        point.put("customers", incident.getAffectedCustomers());
        point.put("position", List.of(coordinates[0], coordinates[1]));
        point.put(
                "hasGpsPin",
                incident.getDistrict() != null && incident.getDistrict().equalsIgnoreCase("GPS pin")
        );
        return point;
    }

    private String deriveMapAreaLabel(String fullLocation) {
        if (fullLocation == null || fullLocation.isBlank()) return "Unknown";
        String[] parts = fullLocation.split(",");
        if (parts.length >= 2) {
            return parts[parts.length - 2].trim();
        }
        return fullLocation;
    }

    private double[] resolveCoordinates(Incident incident) {
        if (incident.getLatitude() != null && incident.getLongitude() != null) {
            return new double[]{incident.getLatitude(), incident.getLongitude()};
        }
        return com.powergrid.incident.util.RwandaGeoUtil.coordinatesFromAdministrativeText(
                incident.getDistrict(),
                incident.getLocation()
        );
    }

    private Map<String, Object> stat(String title, String value, String hint, String tone) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("title", title);
        item.put("value", value);
        item.put("hint", hint);
        item.put("tone", tone);
        return item;
    }

    private List<Map<String, Object>> mockVolumeTrend(long total) {
        int base = Math.max((int) total / 7, 4);
        return List.of(
                volume("Mon", base + 2, base + 1),
                volume("Tue", base + 4, base + 3),
                volume("Wed", base + 3, base + 4),
                volume("Thu", base + 5, base + 4),
                volume("Fri", base + 4, base + 3),
                volume("Sat", base + 1, base + 2),
                volume("Sun", base, base + 1)
        );
    }

    private Map<String, Object> volume(String day, int reported, int resolved) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("day", day);
        row.put("reported", reported);
        row.put("resolved", resolved);
        return row;
    }

    private Map<String, Object> article(String title, String category, int views) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("title", title);
        row.put("category", category);
        row.put("views", views);
        return row;
    }

    private Map<String, Object> team(String name, String lead, String status, String location, int workload, int etaMinutes) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("name", name);
        row.put("lead", lead);
        row.put("status", status);
        row.put("location", location);
        row.put("workload", workload);
        row.put("etaMinutes", etaMinutes);
        row.put("busy", !"Available".equals(status));
        return row;
    }

    private Map<String, Object> vehicle(String name, String status, String location, int utilization) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("name", name);
        row.put("status", status);
        row.put("location", location);
        row.put("utilization", utilization);
        return row;
    }

    private Map<String, Object> dispatch(String id, String incident, String team, String eta, String time, String status) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", id);
        row.put("incident", incident);
        row.put("team", team);
        row.put("eta", eta);
        row.put("time", time);
        row.put("status", status);
        return row;
    }

    private String normalizeRecipientTarget(String rawTarget) {
        if (rawTarget == null) return "CUSTOMER";
        String normalized = rawTarget.trim().toUpperCase(Locale.ROOT);
        if ("SUPERVISOR".equals(normalized) || "BOTH".equals(normalized)) return normalized;
        return "CUSTOMER";
    }

    private List<String> resolveRecipientEmails(String recipientTarget, Incident incident, List<Map<String, String>> registeredUsers) {
        String supervisorEmail = resolveSupervisorEmail(incident, registeredUsers);
        String customerEmail = resolveCustomerEmail(incident, registeredUsers);

        if ("SUPERVISOR".equals(recipientTarget)) {
            return List.of(supervisorEmail);
        }
        if ("BOTH".equals(recipientTarget)) {
            if (customerEmail.isBlank()) return List.of(supervisorEmail);
            return List.of(supervisorEmail, customerEmail);
        }
        if (customerEmail.isBlank()) return List.of();
        return List.of(customerEmail);
    }

    private String resolveRecipientLabel(String recipientTarget, Incident incident) {
        if ("SUPERVISOR".equals(recipientTarget)) {
            return "Supervisor";
        }
        if ("BOTH".equals(recipientTarget)) {
            return "Supervisor + Incident Reporter";
        }
        String reporterName = incident.getReporterName();
        if (reporterName == null || reporterName.isBlank()) return "Incident Reporter";
        return reporterName;
    }

    private String resolveSupervisorEmail(Incident incident, List<Map<String, String>> registeredUsers) {
        String incidentDistrict = incident.getDistrict() == null ? "" : incident.getDistrict().trim();
        List<Map<String, String>> supervisors = registeredUsers.stream()
                .filter(user -> "Supervisor".equalsIgnoreCase(user.getOrDefault("role", "")))
                .toList();
        if (supervisors.isEmpty()) return "";
        if (!incidentDistrict.isBlank()) {
            for (Map<String, String> supervisor : supervisors) {
                String region = supervisor.getOrDefault("region", "");
                if (region.equalsIgnoreCase(incidentDistrict)) {
                    return supervisor.getOrDefault("email", "");
                }
            }
        }
        return supervisors.get(0).getOrDefault("email", "");
    }

    private String resolveCustomerEmail(Incident incident, List<Map<String, String>> registeredUsers) {
        String reportedEmail = incident.getReporterEmail() == null ? "" : incident.getReporterEmail().trim().toLowerCase(Locale.ROOT);
        if (reportedEmail.isBlank()) return "";
        return registeredUsers.stream()
                .map(user -> user.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT))
                .filter(email -> !email.isBlank())
                .filter(email -> email.equals(reportedEmail))
                .findFirst()
                .orElse(reportedEmail);
    }

    private List<Map<String, String>> listRegisteredUsers() {
        try {
            ResponseEntity<List<Map<String, String>>> response = restTemplate.exchange(
                    authUsersEndpoint,
                    HttpMethod.GET,
                    null,
                    new ParameterizedTypeReference<>() {
                    }
            );
            List<Map<String, String>> users = response.getBody();
            return users == null ? List.of() : users;
        } catch (Exception ex) {
            return List.of();
        }
    }

    private String sendEmailUpdate(Incident incident, List<String> recipients, String recipientTarget, String content) {
        if (recipients.isEmpty()) {
            return "Delivery failed: no recipient email configured.";
        }
        if (!emailEnabled) {
            return "Delivery failed: SMTP email is disabled (set MAIL_ENABLED=true).";
        }
        if (fromEmailAddress.isBlank()) {
            return "Delivery failed: sender email is not configured (set MAIL_FROM or MAIL_USERNAME).";
        }
        String subject = "PowerGrid Incident Update - " + incident.getReferenceNumber();
        String body = buildEmailBody(incident, recipientTarget, content);
        try {
            for (String to : recipients) {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
                helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
                helper.setTo(to);
                helper.setSubject(subject);
                helper.setText(body, false);
                mailSender.send(message);
            }
            return "Email sent to " + String.join(", ", recipients);
        } catch (Exception ex) {
            return "Delivery failed: " + ex.getMessage();
        }
    }

    private String buildEmailBody(Incident incident, String recipientTarget, String content) {
        return String.join("\n",
                "Dear recipient,",
                "",
                "You have a new update for incident " + incident.getReferenceNumber() + ".",
                "Incident type: " + incident.getIncidentType(),
                "Location: " + incident.getLocation(),
                "Current status: " + incident.getStatus().name(),
                "Target audience: " + recipientTarget,
                "",
                "Message:",
                content,
                "",
                "PowerGrid Incident Management System"
        );
    }

    private Map<String, Object> mapClassificationIncident(Incident incident) {
        String text = (incident.getDescription() == null || incident.getDescription().isBlank())
                ? incident.getIncidentType() + " reported in " + incident.getLocation()
                : incident.getDescription();
        String predictedType = predictIncidentType(incident);
        double confidence = confidenceScore(incident, predictedType);
        String probableCause = probableCause(incident);
        String override = classificationOverrides.getOrDefault(incident.getReferenceNumber(), "");

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", incident.getReferenceNumber());
        row.put("text", text);
        row.put("predictedType", predictedType);
        row.put("effectiveType", override.isBlank() ? predictedType : override);
        row.put("overridden", !override.isBlank());
        row.put("confidence", confidence);
        row.put("priority", toTitleCase(incident.getPriority().name()));
        row.put("probableCause", probableCause);
        row.put("affectedEstimate", incident.getAffectedCustomers());
        row.put("etaMinutes", estimateEtaMinutes(incident));
        row.put("slaBreachRiskPct", estimateSlaRiskPct(incident));
        return row;
    }

    private List<Map<String, Object>> classificationPerformance(int queueSize) {
        int boost = Math.min(5, Math.max(0, queueSize / 5));
        return List.of(
                perf("W1", 81 + boost, 78 + boost),
                perf("W2", 84 + boost, 80 + boost),
                perf("W3", 86 + boost, 82 + boost),
                perf("W4", 88 + boost, 85 + boost)
        );
    }

    private Map<String, Object> perf(String week, int precision, int recall) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("week", week);
        row.put("precision", precision);
        row.put("recall", recall);
        return row;
    }

    private List<Map<String, Object>> buildOutageForecast(List<Incident> incidents) {
        Map<Integer, Long> historicalByWeek = new HashMap<>();
        for (Incident incident : incidents) {
            int week = incident.getOccurredAt().getDayOfYear() / 7;
            historicalByWeek.merge(week, 1L, Long::sum);
        }
        int currentWeek = java.time.OffsetDateTime.now().getDayOfYear() / 7;
        List<Map<String, Object>> rows = new ArrayList<>();
        int rolling = 0;
        int count = 0;
        for (int i = 4; i >= 1; i--) {
            int weekKey = currentWeek - i;
            int value = Math.toIntExact(historicalByWeek.getOrDefault(weekKey, 0L));
            rolling += value;
            count++;
            rows.add(forecastRow("W" + (5 - i), value, null));
        }
        int baseline = count == 0 ? 0 : Math.max(1, rolling / count);
        for (int i = 1; i <= 4; i++) {
            int predicted = Math.max(1, baseline + (i % 2 == 0 ? 3 : -1) + i);
            rows.add(forecastRow("W" + (4 + i), null, predicted));
        }
        return rows;
    }

    private Map<String, Object> forecastRow(String period, Integer historical, Integer predicted) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("period", period);
        row.put("historical", historical);
        row.put("predicted", predicted);
        return row;
    }

    private List<Map<String, Object>> buildRiskAreas(List<Incident> incidents) {
        Map<String, List<Incident>> byDistrict = new HashMap<>();
        for (Incident incident : incidents) {
            String district = incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict();
            byDistrict.computeIfAbsent(district, key -> new ArrayList<>()).add(incident);
        }
        return byDistrict.entrySet().stream()
                .map(entry -> {
                    String district = entry.getKey();
                    List<Incident> districtIncidents = entry.getValue();
                    long critical = districtIncidents.stream().filter(i -> "CRITICAL".equals(i.getPriority().name())).count();
                    int probability = Math.min(95, 25 + districtIncidents.size() * 6 + (int) critical * 8);
                    String risk = probability >= 75 ? "High" : probability >= 50 ? "Medium" : "Low";
                    String factor = critical > 0
                            ? "High critical-incident concentration in recent records"
                            : "Incident volume trend and historical distribution";
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("area", district + " District");
                    row.put("risk", risk);
                    row.put("probability", probability);
                    row.put("factor", factor);
                    return row;
                })
                .sorted((a, b) -> Integer.compare((Integer) b.get("probability"), (Integer) a.get("probability")))
                .limit(6)
                .toList();
    }

    private List<Map<String, Object>> buildEquipmentRisk(List<Incident> incidents) {
        return incidents.stream()
                .sorted(Comparator.comparingInt((Incident i) -> i.getAffectedCustomers() == null ? 0 : i.getAffectedCustomers()).reversed())
                .limit(6)
                .map(incident -> {
                    int affected = incident.getAffectedCustomers() == null ? 0 : incident.getAffectedCustomers();
                    int risk = Math.min(98, 35 + affected / 8 + ("CRITICAL".equals(incident.getPriority().name()) ? 18 : 0));
                    String district = incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict();
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("equipment", "Asset-" + incident.getReferenceNumber());
                    row.put("location", district);
                    row.put("risk", risk);
                    row.put("maintenance", risk >= 85 ? "Overdue" : risk >= 65 ? "2 weeks" : "1 month");
                    return row;
                })
                .toList();
    }

    private int estimateEtaMinutes(Incident incident) {
        int base = switch (incident.getPriority().name()) {
            case "CRITICAL" -> 170;
            case "HIGH" -> 240;
            case "MEDIUM" -> 320;
            default -> 420;
        };
        int affectedWeight = Math.min(180, Math.max(0, (incident.getAffectedCustomers() == null ? 0 : incident.getAffectedCustomers()) / 3));
        int typeWeight = incident.getIncidentType().toLowerCase(Locale.ROOT).contains("transformer") ? 75 : 20;
        return base + affectedWeight + typeWeight;
    }

    private int estimateSlaRiskPct(Incident incident) {
        int eta = estimateEtaMinutes(incident);
        int target = switch (incident.getPriority().name()) {
            case "CRITICAL" -> 120;
            case "HIGH" -> 240;
            case "MEDIUM" -> 360;
            default -> 480;
        };
        int ratio = (int) Math.round((eta * 100.0) / target);
        return Math.min(99, Math.max(8, ratio));
    }

    private String predictIncidentType(Incident incident) {
        String text = (incident.getDescription() == null ? "" : incident.getDescription()) + " " + incident.getIncidentType();
        String normalized = text.toLowerCase(Locale.ROOT);
        if (normalized.contains("transformer")) return "Transformer Issue";
        if (normalized.contains("voltage")) return "Voltage Fluctuation";
        if (normalized.contains("line")) return "Line Fault";
        if (normalized.contains("maintenance")) return "Planned Maintenance";
        return "Power Outage";
    }

    private double confidenceScore(Incident incident, String predictedType) {
        double score = 0.72;
        String incidentType = incident.getIncidentType() == null ? "" : incident.getIncidentType();
        if (incidentType.equalsIgnoreCase(predictedType)) score += 0.17;
        if (incident.getDescription() != null && incident.getDescription().length() > 35) score += 0.05;
        if ("CRITICAL".equals(incident.getPriority().name())) score += 0.03;
        return Math.min(0.98, score);
    }

    private String probableCause(Incident incident) {
        String text = ((incident.getDescription() == null ? "" : incident.getDescription()) + " " + incident.getIncidentType()).toLowerCase(Locale.ROOT);
        if (text.contains("maintenance")) return "Scheduled Maintenance";
        if (text.contains("transformer") || text.contains("equipment")) return "Equipment Failure";
        if (text.contains("line") || text.contains("cable")) return "Distribution Line Fault";
        if (text.contains("storm") || text.contains("rain") || text.contains("weather")) return "Weather Impact";
        return "Operational";
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchAiClassification(List<Incident> incidents) {
        if (aiServiceBaseUrl.isBlank()) return null;
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("incidents", incidents.stream().map(this::mapIncidentForAiService).toList());
        payload.put("overrides", classificationOverrides);
        try {
            return restTemplate.postForObject(aiServiceBaseUrl + "/api/v1/ai/classification/analyze", payload, Map.class);
        } catch (Exception ex) {
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchAiPredictive(List<Incident> incidents) {
        if (aiServiceBaseUrl.isBlank()) return null;
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("incidents", incidents.stream().map(this::mapIncidentForAiService).toList());
        try {
            return restTemplate.postForObject(aiServiceBaseUrl + "/api/v1/ai/predictive/analyze", payload, Map.class);
        } catch (Exception ex) {
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchAiAssistantSummary(List<Incident> incidents) {
        if (aiServiceBaseUrl.isBlank()) return null;
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("incidents", incidents.stream().map(this::mapIncidentForAiService).toList());
        try {
            return restTemplate.postForObject(aiServiceBaseUrl + "/api/v1/ai/assistant/summary", payload, Map.class);
        } catch (Exception ex) {
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchAiModelStatus() {
        if (aiServiceBaseUrl.isBlank()) return null;
        try {
            return restTemplate.getForObject(aiServiceBaseUrl + "/api/v1/ai/models/status", Map.class);
        } catch (Exception ex) {
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchAiRca(List<Incident> incidents, String incidentId) {
        if (aiServiceBaseUrl.isBlank()) return null;
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("incidents", incidents.stream().map(this::mapIncidentForAiService).toList());
        if (incidentId != null && !incidentId.isBlank()) {
            payload.put("incidentId", incidentId);
        }
        try {
            return restTemplate.postForObject(aiServiceBaseUrl + "/api/v1/ai/rca/analyze", payload, Map.class);
        } catch (Exception ex) {
            return null;
        }
    }

    private Map<String, Object> mapIncidentForAiService(Incident incident) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", incident.getReferenceNumber());
        row.put("incidentType", incident.getIncidentType());
        row.put("description", incident.getDescription());
        row.put("priority", incident.getPriority() == null ? null : incident.getPriority().name());
        row.put("affectedCustomers", incident.getAffectedCustomers());
        row.put("district", incident.getDistrict());
        row.put("occurredAt", incident.getOccurredAt() == null ? null : incident.getOccurredAt().toString());
        return row;
    }

    private Incident resolveIncidentByKey(String referenceKey) {
        if (referenceKey == null || referenceKey.isBlank()) {
            throw new IllegalArgumentException("Incident reference is required.");
        }
        String trimmed = referenceKey.trim();
        try {
            UUID id = UUID.fromString(trimmed);
            return incidentRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + trimmed));
        } catch (IllegalArgumentException ignored) {
            // Not a UUID — resolve by customer reference (INC-n).
        }
        List<Incident> matches = incidentRepository.findAllByReferenceNumber(trimmed);
        if (matches.size() == 1) {
            return matches.get(0);
        }
        if (matches.isEmpty()) {
            throw new IllegalArgumentException("Incident not found: " + trimmed);
        }
        throw new IllegalArgumentException(
                "Multiple incidents use reference " + trimmed + ". Select the incident from the list."
        );
    }

    private String toTitleCase(String value) {
        String normalized = value.toLowerCase(Locale.ROOT).replace('_', ' ');
        String[] parts = normalized.split(" ");
        List<String> titled = new ArrayList<>();
        for (String part : parts) {
            if (part.isBlank()) continue;
            titled.add(part.substring(0, 1).toUpperCase(Locale.ROOT) + part.substring(1));
        }
        return String.join(" ", titled);
    }
}
