package com.powergrid.incident.service;

import com.powergrid.incident.dto.AssignIncidentRequest;
import com.powergrid.incident.model.AssignmentNotification;
import com.powergrid.incident.model.DispatchRecord;
import com.powergrid.incident.model.FieldTeam;
import com.powergrid.incident.model.Incident;
import com.powergrid.incident.model.IncidentStatus;
import com.powergrid.incident.repository.AssignmentNotificationRepository;
import com.powergrid.incident.repository.DispatchRecordRepository;
import com.powergrid.incident.repository.FieldTeamRepository;
import com.powergrid.incident.repository.IncidentRepository;
import com.powergrid.incident.util.RwandaGeoUtil;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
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

import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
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

    private static final DateTimeFormatter NOTIFICATION_TIME = new DateTimeFormatterBuilder()
            .appendPattern("MMM d, HH:mm")
            .toFormatter(Locale.ENGLISH);

    private final FieldTeamRepository fieldTeamRepository;
    private final DispatchRecordRepository dispatchRecordRepository;
    private final AssignmentNotificationRepository assignmentNotificationRepository;
    private final IncidentRepository incidentRepository;
    private final IncidentDomainService incidentDomainService;
    private final PermissionCheckService permissionCheckService;
    private final JavaMailSender mailSender;
    private final RestTemplate restTemplate = new RestTemplate();
    private final AtomicLong dispatchCounter = new AtomicLong(1000);
    private final String authFieldStaffEndpoint;
    private final String authSettingsEndpoint;
    private final boolean emailEnabled;
    private final String fromEmailAddress;
    private final String fromDisplayName;

    public ResourceDispatchService(
            FieldTeamRepository fieldTeamRepository,
            DispatchRecordRepository dispatchRecordRepository,
            AssignmentNotificationRepository assignmentNotificationRepository,
            IncidentRepository incidentRepository,
            IncidentDomainService incidentDomainService,
            PermissionCheckService permissionCheckService,
            JavaMailSender mailSender,
            @Value("${app.auth.field-staff-endpoint:http://localhost:8080/api/v1/auth/field-staff}") String authFieldStaffEndpoint,
            @Value("${app.auth.settings-endpoint:http://localhost:8080/api/v1/auth/settings}") String authSettingsEndpoint,
            @Value("${app.notifications.email.enabled:false}") boolean emailEnabled,
            @Value("${app.notifications.email.from:}") String fromEmailAddress,
            @Value("${app.notifications.email.from-name:PowerGrid}") String fromDisplayName
    ) {
        this.fieldTeamRepository = fieldTeamRepository;
        this.dispatchRecordRepository = dispatchRecordRepository;
        this.assignmentNotificationRepository = assignmentNotificationRepository;
        this.incidentRepository = incidentRepository;
        this.incidentDomainService = incidentDomainService;
        this.permissionCheckService = permissionCheckService;
        this.mailSender = mailSender;
        this.authFieldStaffEndpoint = authFieldStaffEndpoint;
        this.authSettingsEndpoint = authSettingsEndpoint;
        this.emailEnabled = emailEnabled;
        this.fromEmailAddress = fromEmailAddress == null ? "" : fromEmailAddress.trim();
        this.fromDisplayName = fromDisplayName == null ? "PowerGrid" : fromDisplayName.trim();
    }

    public List<Map<String, String>> getAssignmentNotifications(String requesterEmail) {
        if (requesterEmail == null || requesterEmail.isBlank()) {
            return List.of();
        }
        return assignmentNotificationRepository
                .findTop30ByTechnicianEmailIgnoreCaseOrderByCreatedAtDesc(requesterEmail.trim())
                .stream()
                .map(this::mapAssignmentNotification)
                .toList();
    }

    public List<String> getMyTeamNames(String requesterEmail, String requesterRole) {
        if (requesterEmail == null || requesterEmail.isBlank()) {
            return List.of();
        }
        String userId = resolveUserIdByEmail(requesterEmail, requesterRole);
        if (userId == null) {
            return List.of();
        }
        return fieldTeamRepository.findAll().stream()
                .filter(team -> teamIncludesUser(team, userId))
                .map(FieldTeam::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();
    }

    public Map<String, Object> getResources(String requesterEmail, String requesterRole) {
        ensureTeamsManage(requesterEmail);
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
        ensureTeamsManage(requesterEmail);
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

    public Map<String, Object> createTeam(Map<String, Object> payload, String requesterEmail, String requesterRole) {
        ensureTeamsManage(requesterEmail);
        String name = requiredString(payload, "name");
        String leadUserId = requiredString(payload, "leadUserId");
        String baseDistrict = requiredString(payload, "baseDistrict");
        List<String> memberUserIds = parseMemberIds(payload.get("memberUserIds"), leadUserId);

        if (fieldTeamRepository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("A team with this name already exists.");
        }
        validateTeamMembership(null, memberUserIds, baseDistrict);

        FieldTeam team = new FieldTeam();
        team.setName(name.trim());
        team.setLeadUserId(leadUserId.trim());
        team.setMemberUserIds(memberUserIds);
        team.setBaseDistrict(baseDistrict.trim());
        FieldTeam saved = fieldTeamRepository.save(team);
        return mapTeam(saved, List.of(), Set.of());
    }

    public Map<String, Object> updateTeam(UUID teamId, Map<String, Object> payload, String requesterEmail, String requesterRole) {
        ensureTeamsManage(requesterEmail);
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
        validateTeamMembership(teamId, memberUserIds, baseDistrict);

        team.setName(name.trim());
        team.setLeadUserId(leadUserId.trim());
        team.setMemberUserIds(memberUserIds);
        team.setBaseDistrict(baseDistrict.trim());
        return mapTeam(fieldTeamRepository.save(team), List.of(), Set.of());
    }

    public Map<String, String> deleteTeam(UUID teamId, String requesterEmail, String requesterRole) {
        ensureTeamsManage(requesterEmail);
        if (!fieldTeamRepository.existsById(teamId)) {
            throw new IllegalArgumentException("Team not found.");
        }
        fieldTeamRepository.deleteById(teamId);
        return Map.of("message", "Team deleted.");
    }

    public Map<String, Object> dispatchTeam(String incidentId, UUID teamId, String requesterEmail, String requesterRole) {
        ensureTeamsManage(requesterEmail);
        Incident incident = findIncident(incidentId);
        FieldTeam team = fieldTeamRepository.findById(teamId)
                .orElseThrow(() -> new IllegalArgumentException("Team not found."));

        if (!isOpenIncident(incident)) {
            throw new IllegalArgumentException("This incident is already closed or resolved.");
        }

        double[] incidentCoords = incidentCoordinates(incident);
        List<Map<String, String>> technicians = listTechnicians(requesterEmail, requesterRole);
        double[] teamCoords = teamCoordinatesFromMembers(team, technicians, incidentCoords);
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

        List<String> notifiedEmails = notifyTechniciansOnDispatch(team, incident, technicians, etaMinutes);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", team.getName() + " assigned to " + incident.getReferenceNumber()
                + ". " + notifiedEmails.size() + " technician(s) notified.");
        response.put("dispatch", mapDispatchRecord(record));
        response.put("incidentId", incident.getReferenceNumber());
        response.put("teamName", team.getName());
        response.put("etaMinutes", etaMinutes);
        response.put("notifiedTechnicians", notifiedEmails.size());
        return response;
    }

    private Map<String, Object> scoreTeam(
            FieldTeam team,
            Incident incident,
            double[] incidentCoords,
            List<Map<String, String>> technicians,
            Set<String> busyTeamNames
    ) {
        Map<String, Map<String, String>> techById = technicians.stream()
                .collect(Collectors.toMap(user -> user.getOrDefault("id", ""), user -> user, (a, b) -> a));
        Set<String> memberIds = new LinkedHashSet<>(team.getMemberUserIds());
        memberIds.add(team.getLeadUserId());

        double[] teamCoords = teamCoordinatesFromMembers(team, technicians, incidentCoords);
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
            reasons.add("nearest crew member is within ~" + Math.round(distanceKm) + " km of the outage");
        } else {
            reasons.add("nearest crew member is ~" + Math.round(distanceKm) + " km from the incident");
        }

        long matchedMembers = memberIds.stream()
                .map(techById::get)
                .filter(Objects::nonNull)
                .filter(user -> workAddressMatchesIncident(technicianWorkAddress(user), incident))
                .count();
        if (matchedMembers > 0) {
            score += matchedMembers * 10;
            reasons.add(matchedMembers + " technician(s) work in the same area as the incident");
        }

        long locatedMembers = memberIds.stream()
                .map(techById::get)
                .filter(Objects::nonNull)
                .filter(user -> hasWorkAddress(user))
                .count();
        if (locatedMembers > 0) {
            score += locatedMembers * 12;
            reasons.add(locatedMembers + " technician(s) have a registered work address near this incident");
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

    private double[] technicianCoordinates(Map<String, String> technician) {
        String workAddress = technicianWorkAddress(technician);
        return RwandaGeoUtil.coordinatesFromAdministrativeText(workAddress, workAddress);
    }

    private String technicianWorkAddress(Map<String, String> technician) {
        String region = technician.getOrDefault("region", "");
        if ("N/A".equalsIgnoreCase(region)) {
            region = "";
        }
        if (region != null && !region.isBlank()) {
            return region.trim();
        }
        String legacyAddress = technician.getOrDefault("address", "");
        return legacyAddress == null ? "" : legacyAddress.trim();
    }

    private boolean hasWorkAddress(Map<String, String> technician) {
        return !technicianWorkAddress(technician).isBlank();
    }

    private boolean workAddressMatchesIncident(String workAddress, Incident incident) {
        if (workAddress == null || workAddress.isBlank() || "N/A".equalsIgnoreCase(workAddress)) {
            return false;
        }
        return RwandaGeoUtil.districtsMatch(workAddress, incident.getDistrict())
                || (incident.getLocation() != null && incident.getLocation().toLowerCase(Locale.ROOT).contains(workAddress.toLowerCase(Locale.ROOT)));
    }

    private double[] teamCoordinatesFromMembers(
            FieldTeam team,
            List<Map<String, String>> technicians,
            double[] incidentCoords
    ) {
        Map<String, Map<String, String>> techById = technicians.stream()
                .collect(Collectors.toMap(user -> user.getOrDefault("id", ""), user -> user, (a, b) -> a));
        Set<String> memberIds = new LinkedHashSet<>(team.getMemberUserIds());
        memberIds.add(team.getLeadUserId());

        double bestDistance = Double.MAX_VALUE;
        double[] bestCoords = null;
        for (String memberId : memberIds) {
            Map<String, String> technician = techById.get(memberId);
            if (technician == null) {
                continue;
            }
            double[] coords = technicianCoordinates(technician);
            double distanceKm = RwandaGeoUtil.distanceKm(
                    incidentCoords[0], incidentCoords[1], coords[0], coords[1]
            );
            if (distanceKm < bestDistance) {
                bestDistance = distanceKm;
                bestCoords = coords;
            }
        }

        if (bestCoords != null) {
            return bestCoords;
        }
        return RwandaGeoUtil.coordinatesFromAdministrativeText(team.getBaseDistrict(), team.getBaseDistrict());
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
        try {
            UUID id = UUID.fromString(reference);
            return incidentRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Incident not found."));
        } catch (IllegalArgumentException ignored) {
            // Not a UUID — resolve by customer reference (INC-n).
        }
        List<Incident> matches = incidentRepository.findAllByReferenceNumber(reference);
        if (matches.size() == 1) {
            return matches.get(0);
        }
        if (matches.isEmpty()) {
            throw new IllegalArgumentException("Incident not found.");
        }
        throw new IllegalArgumentException(
                "Multiple incidents use reference " + reference + ". Select the incident from the list."
        );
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

    private void ensureTeamsManage(String requesterEmail) {
        permissionCheckService.requirePermission(
                requesterEmail,
                "teams.manage",
                "Forbidden: you need Manage Teams permission to use dispatch and resources."
        );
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

    private void validateTeamMembership(UUID excludeTeamId, List<String> memberIds, String baseDistrict) {
        for (FieldTeam other : fieldTeamRepository.findAll()) {
            if (excludeTeamId != null && excludeTeamId.equals(other.getId())) {
                continue;
            }
            Set<String> otherMembers = memberIdsOfTeam(other);
            for (String memberId : memberIds) {
                if (!otherMembers.contains(memberId)) {
                    continue;
                }
                if (!RwandaGeoUtil.districtsMatch(baseDistrict, other.getBaseDistrict())) {
                    throw new IllegalArgumentException(
                            "A technician cannot belong to two crews in different areas. "
                                    + "They are already on \"" + other.getName() + "\" (" + other.getBaseDistrict() + "). "
                                    + "Remove them from that team first, or update their work address in User Management.");
                }
                throw new IllegalArgumentException(
                        "A technician is already on crew \"" + other.getName() + "\". "
                                + "Remove them from that team before adding them here.");
            }
        }
    }

    private Set<String> memberIdsOfTeam(FieldTeam team) {
        Set<String> ids = new LinkedHashSet<>(team.getMemberUserIds());
        if (team.getLeadUserId() != null && !team.getLeadUserId().isBlank()) {
            ids.add(team.getLeadUserId().trim());
        }
        return ids;
    }

    private boolean teamIncludesUser(FieldTeam team, String userId) {
        return memberIdsOfTeam(team).contains(userId);
    }

    private String resolveUserIdByEmail(String email, String requesterRole) {
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        String fromStaff = listTechnicians(email, requesterRole).stream()
                .filter(user -> normalized.equalsIgnoreCase(user.getOrDefault("email", "")))
                .map(user -> user.getOrDefault("id", ""))
                .filter(id -> !id.isBlank())
                .findFirst()
                .orElse(null);
        if (fromStaff != null) {
            return fromStaff;
        }
        return resolveUserIdFromAuthSettings(email);
    }

    @SuppressWarnings("unchecked")
    private String resolveUserIdFromAuthSettings(String email) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("X-User-Email", email.trim());
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    authSettingsEndpoint,
                    HttpMethod.GET,
                    new HttpEntity<>(headers),
                    new ParameterizedTypeReference<>() {
                    }
            );
            Map<String, Object> body = response.getBody();
            if (body == null) {
                return null;
            }
            Object profileRaw = body.get("profile");
            if (!(profileRaw instanceof Map<?, ?> profile)) {
                return null;
            }
            Object userId = profile.get("userId");
            return userId == null ? null : String.valueOf(userId).trim();
        } catch (Exception ex) {
            return null;
        }
    }

    private List<String> notifyTechniciansOnDispatch(
            FieldTeam team,
            Incident incident,
            List<Map<String, String>> technicians,
            int etaMinutes
    ) {
        Map<String, Map<String, String>> techById = technicians.stream()
                .collect(Collectors.toMap(user -> user.getOrDefault("id", ""), user -> user, (a, b) -> a));
        Set<String> memberIds = memberIdsOfTeam(team);
        List<String> notified = new ArrayList<>();
        String location = incident.getDistrict() == null || incident.getDistrict().isBlank()
                ? incident.getLocation()
                : incident.getDistrict();
        String inAppMessage = team.getName() + " assigned to " + incident.getReferenceNumber()
                + " at " + location + ". ETA ~" + etaMinutes + " min.";

        for (String memberId : memberIds) {
            Map<String, String> technician = techById.get(memberId);
            if (technician == null) {
                continue;
            }
            String email = technician.getOrDefault("email", "").trim();
            if (email.isBlank()) {
                continue;
            }
            AssignmentNotification notification = new AssignmentNotification();
            notification.setTechnicianEmail(email);
            notification.setIncidentReference(incident.getReferenceNumber());
            notification.setTeamName(team.getName());
            notification.setMessage(inAppMessage);
            assignmentNotificationRepository.save(notification);
            sendAssignmentEmail(email, incident, team.getName(), etaMinutes, inAppMessage);
            notified.add(email);
        }
        return notified;
    }

    private void sendAssignmentEmail(
            String toEmail,
            Incident incident,
            String teamName,
            int etaMinutes,
            String inAppMessage
    ) {
        if (!emailEnabled || fromEmailAddress.isBlank()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
            helper.setTo(toEmail);
            helper.setSubject("PowerGrid — New assignment: " + incident.getReferenceNumber());
            helper.setText(String.join("\n",
                    "Hello,",
                    "",
                    "Your crew has been assigned to an incident.",
                    "",
                    inAppMessage,
                    "",
                    "Incident: " + incident.getReferenceNumber(),
                    "Type: " + incident.getIncidentType(),
                    "Location: " + incident.getLocation(),
                    "Priority: " + incident.getPriority().name(),
                    "Crew: " + teamName,
                    "Estimated arrival: ~" + etaMinutes + " minutes",
                    "",
                    "Sign in to PowerGrid to view details and update status.",
                    "",
                    "PowerGrid"
            ), false);
            mailSender.send(message);
        } catch (Exception ignored) {
            // In-app notification is still stored; email is best-effort.
        }
    }

    private Map<String, String> mapAssignmentNotification(AssignmentNotification notification) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("id", "assign-" + notification.getId());
        row.put("title", "New field assignment");
        row.put("message", notification.getMessage());
        row.put("tone", "warning");
        row.put("incidentId", notification.getIncidentReference());
        row.put("time", notification.getCreatedAt().format(NOTIFICATION_TIME));
        return row;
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
