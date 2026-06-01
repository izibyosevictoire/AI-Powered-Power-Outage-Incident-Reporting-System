package com.powergrid.incident.service;

import com.powergrid.incident.dto.AssignIncidentRequest;
import com.powergrid.incident.model.DispatchRecord;
import com.powergrid.incident.model.FieldTeam;
import com.powergrid.incident.model.Incident;
import com.powergrid.incident.model.IncidentStatus;
import com.powergrid.incident.repository.DispatchRecordRepository;
import com.powergrid.incident.repository.FieldTeamRepository;
import com.powergrid.incident.repository.IncidentRepository;
import com.powergrid.incident.util.RwandaGeoUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Service
public class ResourceDispatchService {

    private static final DateTimeFormatter DISPATCH_TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final FieldTeamRepository fieldTeamRepository;
    private final DispatchRecordRepository dispatchRecordRepository;
    private final IncidentRepository incidentRepository;
    private final IncidentDomainService incidentDomainService;
    private final RestTemplate restTemplate = new RestTemplate();
    private final AtomicLong dispatchCounter = new AtomicLong(1000);
    private final String authFieldStaffEndpoint;

    public ResourceDispatchService(
            FieldTeamRepository fieldTeamRepository,
            DispatchRecordRepository dispatchRecordRepository,
            IncidentRepository incidentRepository,
            IncidentDomainService incidentDomainService,
            @Value("${app.auth.field-staff-endpoint:http://localhost:8080/api/v1/auth/field-staff}") String authFieldStaffEndpoint
    ) {
        this.fieldTeamRepository = fieldTeamRepository;
        this.dispatchRecordRepository = dispatchRecordRepository;
        this.incidentRepository = incidentRepository;
        this.incidentDomainService = incidentDomainService;
        this.authFieldStaffEndpoint = authFieldStaffEndpoint;
    }

    public Map<String, Object> getResources(String requesterEmail, String requesterRole) {
        ensureSupervisorOrAdministrator(requesterRole);
        List<Map<String, String>> technicians = listTechnicians(requesterEmail, requesterRole);
        List<FieldTeam> teams = fieldTeamRepository.findAll().stream()
                .sorted(Comparator.comparing(FieldTeam::getName, String.CASE_INSENSITIVE_ORDER))
                .toList();
        List<Incident> incidents = incidentRepository.findAll();
        Set<String> busyTeamNames = busyTeamNames(incidents);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("technicians", technicians);
        response.put("teams", teams.stream().map(team -> mapTeam(team, technicians, busyTeamNames)).toList());
        response.put("dispatchHistory", dispatchRecordRepository.findTop50ByOrderByDispatchedAtDesc().stream()
                .map(this::mapDispatchRecord)
                .toList());
        response.put("openIncidents", incidents.stream()
                .filter(this::isOpenIncident)
                .sorted(Comparator.comparing(Incident::getReferenceNumber).reversed())
                .map(this::mapOpenIncident)
                .toList());
        return response;
    }

    public Map<String, Object> recommendTeam(String incidentId, String requesterEmail, String requesterRole) {
        ensureSupervisorOrAdministrator(requesterRole);
        Incident incident = findIncident(incidentId);
        List<Map<String, String>> technicians = listTechnicians(requesterEmail, requesterRole);
        List<FieldTeam> teams = fieldTeamRepository.findAll();
        if (teams.isEmpty()) {
            throw new IllegalStateException("No field teams registered. Create a team before dispatching.");
        }

        List<Incident> incidents = incidentRepository.findAll();
        Set<String> busyTeamNames = busyTeamNames(incidents);
        double[] incidentCoords = incidentCoordinates(incident);

        List<Map<String, Object>> ranked = teams.stream()
                .map(team -> scoreTeam(team, incident, incidentCoords, technicians, busyTeamNames))
                .sorted(Comparator.comparingDouble(row -> -((Number) row.get("score")).doubleValue()))
                .toList();

        Map<String, Object> top = ranked.get(0);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("incidentId", incident.getReferenceNumber());
        response.put("incidentDistrict", incident.getDistrict() == null ? "Unknown" : incident.getDistrict());
        response.put("incidentLocation", incident.getLocation());
        response.put("recommendedTeamId", top.get("teamId"));
        response.put("recommendedTeamName", top.get("teamName"));
        response.put("confidenceScore", top.get("confidenceScore"));
        response.put("etaMinutes", top.get("etaMinutes"));
        response.put("distanceKm", top.get("distanceKm"));
        response.put("reasoning", top.get("reasoning"));
        response.put("alternatives", ranked.stream().skip(1).limit(3).toList());
        response.put("model", "geo-proximity-v1");
        return response;
    }

    public Map<String, Object> createTeam(Map<String, Object> payload, String requesterRole) {
        ensureSupervisorOrAdministrator(requesterRole);
        String name = requiredString(payload, "name");
        String leadUserId = requiredString(payload, "leadUserId");
        String baseDistrict = requiredString(payload, "baseDistrict");
        List<String> memberUserIds = parseMemberIds(payload.get("memberUserIds"), leadUserId);

        if (fieldTeamRepository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("A team with this name already exists.");
        }

        FieldTeam team = new FieldTeam();
        team.setName(name.trim());
        team.setLeadUserId(leadUserId.trim());
        team.setMemberUserIds(memberUserIds);
        team.setBaseDistrict(baseDistrict.trim());
        FieldTeam saved = fieldTeamRepository.save(team);
        return mapTeam(saved, List.of(), Set.of());
    }

    public Map<String, Object> updateTeam(UUID teamId, Map<String, Object> payload, String requesterRole) {
        ensureSupervisorOrAdministrator(requesterRole);
        FieldTeam team = fieldTeamRepository.findById(teamId)
                .orElseThrow(() -> new IllegalArgumentException("Team not found."));

        String name = requiredString(payload, "name");
        String leadUserId = requiredString(payload, "leadUserId");
        String baseDistrict = requiredString(payload, "baseDistrict");
        List<String> memberUserIds = parseMemberIds(payload.get("memberUserIds"), leadUserId);

        fieldTeamRepository.findByNameIgnoreCase(name)
                .filter(existing -> !existing.getId().equals(teamId))
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("A team with this name already exists.");
                });

        team.setName(name.trim());
        team.setLeadUserId(leadUserId.trim());
        team.setMemberUserIds(memberUserIds);
        team.setBaseDistrict(baseDistrict.trim());
        return mapTeam(fieldTeamRepository.save(team), List.of(), Set.of());
    }

    public Map<String, String> deleteTeam(UUID teamId, String requesterRole) {
        ensureSupervisorOrAdministrator(requesterRole);
        if (!fieldTeamRepository.existsById(teamId)) {
            throw new IllegalArgumentException("Team not found.");
        }
        fieldTeamRepository.deleteById(teamId);
        return Map.of("message", "Team deleted.");
    }

    public Map<String, Object> dispatchTeam(String incidentId, UUID teamId, String requesterRole) {
        ensureSupervisorOrAdministrator(requesterRole);
        Incident incident = findIncident(incidentId);
        FieldTeam team = fieldTeamRepository.findById(teamId)
                .orElseThrow(() -> new IllegalArgumentException("Team not found."));

        if (!isOpenIncident(incident)) {
            throw new IllegalArgumentException("This incident is already closed or resolved.");
        }

        double[] incidentCoords = incidentCoordinates(incident);
        double[] teamCoords = RwandaGeoUtil.coordinatesFromAdministrativeText(team.getBaseDistrict(), team.getBaseDistrict());
        int etaMinutes = RwandaGeoUtil.estimateTravelMinutes(
                RwandaGeoUtil.distanceKm(incidentCoords[0], incidentCoords[1], teamCoords[0], teamCoords[1])
        );

        AssignIncidentRequest assignRequest = new AssignIncidentRequest();
        assignRequest.setTeamName(team.getName());
        incidentDomainService.assignTeam(incident.getReferenceNumber(), assignRequest);

        DispatchRecord record = new DispatchRecord();
        record.setDispatchCode("DSP-" + dispatchCounter.incrementAndGet());
        record.setIncidentReference(incident.getReferenceNumber());
        record.setTeamName(team.getName());
        record.setEtaMinutes(etaMinutes);
        record.setStatus("Dispatched");
        dispatchRecordRepository.save(record);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Team dispatched successfully.");
        response.put("dispatch", mapDispatchRecord(record));
        response.put("incidentId", incident.getReferenceNumber());
        response.put("teamName", team.getName());
        response.put("etaMinutes", etaMinutes);
        return response;
    }

    private Map<String, Object> scoreTeam(
            FieldTeam team,
            Incident incident,
            double[] incidentCoords,
            List<Map<String, String>> technicians,
            Set<String> busyTeamNames
    ) {
        double[] teamCoords = RwandaGeoUtil.coordinatesFromAdministrativeText(team.getBaseDistrict(), team.getBaseDistrict());
        double distanceKm = RwandaGeoUtil.distanceKm(
                incidentCoords[0], incidentCoords[1], teamCoords[0], teamCoords[1]
        );
        int etaMinutes = RwandaGeoUtil.estimateTravelMinutes(distanceKm);

        double score = 100.0 / (1.0 + distanceKm * 0.12);
        List<String> reasons = new ArrayList<>();

        if (RwandaGeoUtil.districtsMatch(incident.getDistrict(), team.getBaseDistrict())) {
            score += 45;
            reasons.add("team base is in the same district as the incident (" + team.getBaseDistrict() + ")");
        } else if (distanceKm <= 35) {
            score += 20;
            reasons.add("team base is within ~" + Math.round(distanceKm) + " km of the outage");
        } else {
            reasons.add("team base is ~" + Math.round(distanceKm) + " km from the incident");
        }

        Map<String, Map<String, String>> techById = technicians.stream()
                .collect(Collectors.toMap(user -> user.getOrDefault("id", ""), user -> user, (a, b) -> a));
        Set<String> memberIds = new LinkedHashSet<>(team.getMemberUserIds());
        memberIds.add(team.getLeadUserId());
        long regionalMembers = memberIds.stream()
                .map(techById::get)
                .filter(Objects::nonNull)
                .filter(user -> regionMatchesIncident(user.getOrDefault("region", ""), incident))
                .count();
        if (regionalMembers > 0) {
            score += regionalMembers * 10;
            reasons.add(regionalMembers + " technician(s) are assigned to this region");
        }

        int teamSize = memberIds.size();
        if (teamSize >= 3) {
            score += 8;
            reasons.add("crew size of " + teamSize + " supports faster restoration");
        }

        boolean busy = busyTeamNames.contains(team.getName().toLowerCase(Locale.ROOT));
        if (busy) {
            score -= 55;
            reasons.add("team is currently assigned to another open incident");
        } else {
            score += 15;
            reasons.add("team is available now");
        }

        String priority = incident.getPriority() == null ? "" : incident.getPriority().name();
        if ("CRITICAL".equals(priority) || "HIGH".equals(priority)) {
            score += 6;
            reasons.add("priority incident requires nearest capable crew");
        }

        int confidence = (int) Math.min(99, Math.max(35, Math.round(score)));
        String districtLabel = incident.getDistrict() == null || incident.getDistrict().isBlank()
                ? incident.getLocation()
                : incident.getDistrict();
        String reasoning = "AI recommendation for " + districtLabel + ": "
                + team.getName() + " from " + team.getBaseDistrict()
                + " — " + String.join("; ", reasons) + ".";

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("teamId", team.getId().toString());
        row.put("teamName", team.getName());
        row.put("baseDistrict", team.getBaseDistrict());
        row.put("score", score);
        row.put("confidenceScore", confidence);
        row.put("etaMinutes", etaMinutes);
        row.put("distanceKm", Math.round(distanceKm * 10.0) / 10.0);
        row.put("available", !busy);
        row.put("memberCount", teamSize);
        row.put("reasoning", reasoning);
        return row;
    }

    private Map<String, Object> mapTeam(FieldTeam team, List<Map<String, String>> technicians, Set<String> busyTeamNames) {
        Map<String, Map<String, String>> techById = technicians.stream()
                .collect(Collectors.toMap(user -> user.getOrDefault("id", ""), user -> user, (a, b) -> a));
        Set<String> memberIds = new LinkedHashSet<>(team.getMemberUserIds());
        memberIds.add(team.getLeadUserId());
        boolean busy = busyTeamNames.contains(team.getName().toLowerCase(Locale.ROOT));

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", team.getId().toString());
        row.put("name", team.getName());
        row.put("leadUserId", team.getLeadUserId());
        row.put("leadName", techById.getOrDefault(team.getLeadUserId(), Map.of("name", "Unknown")).getOrDefault("name", "Unknown"));
        row.put("memberUserIds", new ArrayList<>(memberIds));
        row.put("memberNames", memberIds.stream()
                .map(id -> techById.getOrDefault(id, Map.of("name", "Unknown")).getOrDefault("name", "Unknown"))
                .toList());
        row.put("baseDistrict", team.getBaseDistrict());
        row.put("status", busy ? "Assigned" : "Available");
        row.put("memberCount", memberIds.size());
        return row;
    }

    private Map<String, Object> mapDispatchRecord(DispatchRecord record) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", record.getDispatchCode());
        row.put("incident", record.getIncidentReference());
        row.put("team", record.getTeamName());
        row.put("eta", record.getEtaMinutes() + " min");
        row.put("time", record.getDispatchedAt().format(DISPATCH_TIME));
        row.put("status", record.getStatus());
        return row;
    }

    private Map<String, Object> mapOpenIncident(Incident incident) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", incident.getReferenceNumber());
        row.put("type", incident.getIncidentType());
        row.put("area", incident.getDistrict() == null || incident.getDistrict().isBlank() ? incident.getLocation() : incident.getDistrict());
        row.put("location", incident.getLocation());
        row.put("district", incident.getDistrict() == null ? "" : incident.getDistrict());
        row.put("priority", formatPriority(incident.getPriority() == null ? "" : incident.getPriority().name()));
        row.put("affectedCustomers", incident.getAffectedCustomers() == null ? 0 : incident.getAffectedCustomers());
        row.put("assignedTo", incident.getAssignedTeam() == null || incident.getAssignedTeam().isBlank()
                ? "Unassigned"
                : incident.getAssignedTeam());
        return row;
    }

    private String formatPriority(String priority) {
        if (priority.isBlank()) return "Medium";
        return priority.substring(0, 1).toUpperCase(Locale.ROOT) + priority.substring(1).toLowerCase(Locale.ROOT);
    }

    private double[] incidentCoordinates(Incident incident) {
        if (incident.getLatitude() != null && incident.getLongitude() != null) {
            return new double[]{incident.getLatitude(), incident.getLongitude()};
        }
        return RwandaGeoUtil.coordinatesFromAdministrativeText(incident.getDistrict(), incident.getLocation());
    }

    private boolean regionMatchesIncident(String region, Incident incident) {
        if (region == null || region.isBlank() || "N/A".equalsIgnoreCase(region)) {
            return false;
        }
        return RwandaGeoUtil.districtsMatch(region, incident.getDistrict())
                || (incident.getLocation() != null && incident.getLocation().toLowerCase(Locale.ROOT).contains(region.toLowerCase(Locale.ROOT)));
    }

    private Set<String> busyTeamNames(List<Incident> incidents) {
        return incidents.stream()
                .filter(this::isOpenIncident)
                .map(Incident::getAssignedTeam)
                .filter(name -> name != null && !name.isBlank() && !"Unassigned".equalsIgnoreCase(name))
                .map(name -> name.toLowerCase(Locale.ROOT))
                .collect(Collectors.toSet());
    }

    private boolean isOpenIncident(Incident incident) {
        IncidentStatus status = incident.getStatus();
        return status != IncidentStatus.RESOLVED && status != IncidentStatus.CLOSED;
    }

    private Incident findIncident(String incidentId) {
        String reference = incidentId == null ? "" : incidentId.trim();
        if (reference.isBlank()) {
            throw new IllegalArgumentException("incidentId is required.");
        }
        return incidentRepository.findByReferenceNumber(reference)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found."));
    }

    private List<Map<String, String>> listTechnicians(String requesterEmail, String requesterRole) {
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
            return List.of();
        }
    }

    private void ensureSupervisorOrAdministrator(String requesterRole) {
        if (requesterRole == null || requesterRole.isBlank()) {
            throw new SecurityException("Unauthorized: missing requester role.");
        }
        String normalized = requesterRole.trim().toLowerCase(Locale.ROOT);
        if (!normalized.equals("supervisor") && !normalized.equals("administrator") && !normalized.equals("admin")) {
            throw new SecurityException("Forbidden: dispatch access is restricted to supervisors and administrators.");
        }
    }

    private String requiredString(Map<String, Object> payload, String key) {
        Object raw = payload.get(key);
        if (raw == null) {
            throw new IllegalArgumentException(key + " is required.");
        }
        String value = String.valueOf(raw).trim();
        if (value.isBlank()) {
            throw new IllegalArgumentException(key + " is required.");
        }
        return value;
    }

    @SuppressWarnings("unchecked")
    private List<String> parseMemberIds(Object raw, String leadUserId) {
        List<String> memberIds = new ArrayList<>();
        if (raw instanceof List<?> list) {
            for (Object item : list) {
                if (item != null) {
                    String id = String.valueOf(item).trim();
                    if (!id.isBlank()) {
                        memberIds.add(id);
                    }
                }
            }
        }
        if (leadUserId != null && !leadUserId.isBlank()) {
            memberIds.add(leadUserId.trim());
        }
        return memberIds.stream().distinct().toList();
    }
}
