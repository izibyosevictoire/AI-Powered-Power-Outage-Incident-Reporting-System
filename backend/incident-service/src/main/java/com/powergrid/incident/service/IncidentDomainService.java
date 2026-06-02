package com.powergrid.incident.service;

import com.powergrid.incident.dto.AssignIncidentRequest;
import com.powergrid.incident.dto.CreateIncidentRequest;
import com.powergrid.incident.dto.UpdateIncidentStatusRequest;
import com.powergrid.incident.model.Incident;
import com.powergrid.incident.util.RwandaGeoUtil;
import com.powergrid.incident.model.IncidentPriority;
import com.powergrid.incident.model.IncidentStatus;
import com.powergrid.incident.repository.IncidentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Comparator;
import java.util.Optional;
import java.util.UUID;

@Service
public class IncidentDomainService {

    private static final int MAX_ATTACHMENTS = 5;
    private static final int MAX_DESCRIPTION_WORDS = 200;
    private static final long MAX_ATTACHMENT_SIZE_BYTES = 10L * 1024L * 1024L;

    private final IncidentRepository incidentRepository;
    private final IncidentAccessService incidentAccessService;
    private final Path attachmentsDir;

    public IncidentDomainService(
            IncidentRepository incidentRepository,
            IncidentAccessService incidentAccessService,
            @Value("${app.incident.attachments-dir:uploads/incident-attachments}") String attachmentsDir
    ) {
        this.incidentRepository = incidentRepository;
        this.incidentAccessService = incidentAccessService;
        this.attachmentsDir = Path.of(attachmentsDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.attachmentsDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to initialize incident attachments directory.", ex);
        }
    }

    public List<Incident> listAll(String requesterEmail, String requesterRole) {
        List<Incident> incidents = incidentRepository.findAll().stream()
                .sorted(Comparator.comparing(Incident::getOccurredAt).reversed())
                .toList();
        return incidentAccessService.filterForRequester(incidents, requesterEmail, requesterRole);
    }

    public Incident getByReference(String referenceNumber, String requesterEmail, String requesterRole) {
        Incident incident = resolveIncident(referenceNumber, requesterEmail, requesterRole);
        incidentAccessService.ensureCanViewIncident(incident, requesterEmail, requesterRole);
        return incident;
    }

    public Incident create(CreateIncidentRequest request) {
        return create(request, List.of());
    }

    @Transactional
    public Incident create(CreateIncidentRequest request, List<MultipartFile> attachments) {
        validateDescription(request.getDescription());
        requireAttachments(attachments);

        Incident incident = new Incident();
        String reporterEmail = trimOptionalLowercase(request.getReporterEmail());
        String reference = generateReferenceNumber(reporterEmail);
        incident.setReferenceNumber(reference);
        incident.setIncidentType(request.getIncidentType().trim());
        incident.setLocation(request.getLocation().trim());
        incident.setDistrict(trimOptional(request.getDistrict()));
        incident.setDescription(request.getDescription().trim());
        incident.setOccurredAt(request.getOccurredAt());
        incident.setAffectedCustomers(request.getAffectedCustomers());
        incident.setReporterName(trimOptional(request.getReporterName()));
        incident.setReporterEmail(reporterEmail);
        applyCoordinates(incident, request.getLatitude(), request.getLongitude());
        incident.setPriority(derivePriority(request.getAffectedCustomers(), request.getIncidentType()));
        incident.setStatus(IncidentStatus.REPORTED);
        incident.setAssignedTeam("Unassigned");
        incident.setAttachmentUrls(storeAttachments(reference, attachments));
        return incidentRepository.save(incident);
    }

    public Incident updateStatus(String referenceNumber, UpdateIncidentStatusRequest request, String requesterRole) {
        incidentAccessService.ensureCanUpdateStatus(requesterRole);
        if (request.getStatus() == IncidentStatus.CLOSED) {
            throw new IllegalArgumentException("Closed status requires customer confirmation.");
        }
        Incident incident = resolveIncident(referenceNumber, null, requesterRole);
        if (incident.isCustomerConfirmationRequired()) {
            throw new IllegalArgumentException("Customer confirmation is pending. Wait for customer allow or decline first.");
        }
        if (request.getStatus() == IncidentStatus.RESOLVED) {
            if (incident.getStatus() == IncidentStatus.RESOLVED || incident.getStatus() == IncidentStatus.CLOSED) {
                throw new IllegalArgumentException("This incident is already resolved.");
            }
            incident.setStatusBeforeConfirmation(incident.getStatus());
            incident.setCustomerConfirmationRequired(true);
            incident.setCustomerConfirmedAt(null);
            incident.setCustomerDeclinedAt(null);
        } else {
            incident.setStatus(request.getStatus());
            incident.setCustomerConfirmationRequired(false);
            incident.setCustomerConfirmedAt(null);
            incident.setCustomerDeclinedAt(null);
            incident.setStatusBeforeConfirmation(null);
        }
        return incidentRepository.save(incident);
    }

    public Incident confirmResolution(String referenceNumber, String requesterEmail, String requesterRole) {
        Incident incident = resolveIncident(referenceNumber, requesterEmail, requesterRole);
        incidentAccessService.ensureCanConfirmResolution(incident, requesterEmail, requesterRole);
        if (!incident.isCustomerConfirmationRequired()) {
            throw new IllegalArgumentException("This incident is not waiting for customer confirmation.");
        }
        incident.setCustomerConfirmationRequired(false);
        incident.setCustomerConfirmedAt(OffsetDateTime.now(ZoneOffset.UTC));
        incident.setCustomerDeclinedAt(null);
        incident.setStatus(IncidentStatus.RESOLVED);
        incident.setStatusBeforeConfirmation(null);
        return incidentRepository.save(incident);
    }

    public Incident declineResolution(String referenceNumber, String requesterEmail, String requesterRole) {
        Incident incident = resolveIncident(referenceNumber, requesterEmail, requesterRole);
        incidentAccessService.ensureCanConfirmResolution(incident, requesterEmail, requesterRole);
        if (!incident.isCustomerConfirmationRequired()) {
            throw new IllegalArgumentException("This incident is not waiting for customer confirmation.");
        }
        IncidentStatus fallback = incident.getStatusBeforeConfirmation() == null ? IncidentStatus.IN_PROGRESS : incident.getStatusBeforeConfirmation();
        incident.setStatus(fallback);
        incident.setCustomerConfirmationRequired(false);
        incident.setCustomerConfirmedAt(null);
        incident.setCustomerDeclinedAt(OffsetDateTime.now(ZoneOffset.UTC));
        incident.setStatusBeforeConfirmation(null);
        return incidentRepository.save(incident);
    }

    public Incident assignTeam(String referenceNumber, AssignIncidentRequest request) {
        Incident incident = resolveIncident(referenceNumber, null, null);
        incident.setAssignedTeam(request.getTeamName().trim());
        if (incident.getStatus() == IncidentStatus.REPORTED || incident.getStatus() == IncidentStatus.VERIFIED) {
            incident.setStatus(IncidentStatus.ASSIGNED);
        }
        return incidentRepository.save(incident);
    }

    public Incident deleteAttachment(String referenceNumber, String filename) {
        Incident incident = resolveIncident(referenceNumber, null, null);
        String safeFilename = filename == null ? "" : filename.trim();
        if (safeFilename.isBlank()) {
            throw new IllegalArgumentException("Attachment filename is required.");
        }
        String expectedUrl = "/api/v1/incidents/attachments/" + safeFilename;
        List<String> currentUrls = new ArrayList<>(incident.getAttachmentUrls());
        boolean removed = currentUrls.remove(expectedUrl);
        if (!removed) {
            throw new IllegalArgumentException("Attachment not found on this incident.");
        }
        Path filePath = attachmentsDir.resolve(safeFilename).normalize();
        if (!filePath.startsWith(attachmentsDir)) {
            throw new IllegalArgumentException("Invalid attachment filename.");
        }
        try {
            Files.deleteIfExists(filePath);
        } catch (IOException ex) {
            throw new IllegalArgumentException("Unable to delete attachment file.");
        }
        incident.setAttachmentUrls(currentUrls);
        return incidentRepository.save(incident);
    }

    private Incident resolveIncident(String referenceKey, String requesterEmail, String requesterRole) {
        if (referenceKey == null || referenceKey.isBlank()) {
            throw new IllegalArgumentException("Incident reference is required.");
        }
        String trimmed = referenceKey.trim();

        Optional<Incident> byUuid = tryFindByUuid(trimmed);
        if (byUuid.isPresent()) {
            return byUuid.get();
        }

        String normalizedEmail = trimOptionalLowercase(requesterEmail);
        if (incidentAccessService.isCustomer(requesterRole) && normalizedEmail != null) {
            return incidentRepository.findByReferenceNumberAndReporterEmailIgnoreCase(trimmed, normalizedEmail)
                    .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + trimmed));
        }

        List<Incident> matches = incidentRepository.findAllByReferenceNumber(trimmed);
        if (matches.size() == 1) {
            return matches.get(0);
        }
        if (matches.isEmpty()) {
            throw new IllegalArgumentException("Incident not found: " + trimmed);
        }
        throw new IllegalArgumentException(
                "Multiple incidents use reference " + trimmed + ". Open the incident from your incidents list."
        );
    }

    private Optional<Incident> tryFindByUuid(String value) {
        try {
            UUID id = UUID.fromString(value);
            return incidentRepository.findById(id);
        } catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    private List<String> storeAttachments(String referenceNumber, List<MultipartFile> attachments) {
        if (attachments == null || attachments.isEmpty()) return List.of();
        long nonEmptyCount = attachments.stream().filter(file -> file != null && !file.isEmpty()).count();
        if (nonEmptyCount > MAX_ATTACHMENTS) {
            throw new IllegalArgumentException("Maximum " + MAX_ATTACHMENTS + " attachments are allowed.");
        }
        List<String> urls = new ArrayList<>();
        for (MultipartFile file : attachments) {
            if (file == null || file.isEmpty()) continue;
            if (file.getSize() > MAX_ATTACHMENT_SIZE_BYTES) {
                throw new IllegalArgumentException("Each attachment must be at most 10MB.");
            }
            String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
            if (!contentType.startsWith("image/") && !contentType.startsWith("video/")) {
                throw new IllegalArgumentException("Only image and video attachments are supported.");
            }
            String originalName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
            String extension = extractExtension(originalName);
            String filename = referenceNumber + "-" + UUID.randomUUID() + extension;
            Path targetPath = attachmentsDir.resolve(filename).normalize();
            if (!targetPath.startsWith(attachmentsDir)) {
                throw new IllegalArgumentException("Invalid attachment filename.");
            }
            try {
                Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException ex) {
                throw new IllegalArgumentException("Failed to store attachment: " + originalName);
            }
            urls.add("/api/v1/incidents/attachments/" + filename);
        }
        return urls;
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) return "";
        String raw = filename.substring(dot).toLowerCase(Locale.ROOT);
        if (raw.length() > 10) return "";
        return raw;
    }

    private void validateDescription(String description) {
        if (description == null || description.isBlank()) {
            throw new IllegalArgumentException("Description is required.");
        }
        String trimmed = description.trim();
        int words = trimmed.isEmpty() ? 0 : trimmed.split("\\s+").length;
        if (words > MAX_DESCRIPTION_WORDS) {
            throw new IllegalArgumentException("Description must be at most " + MAX_DESCRIPTION_WORDS + " words.");
        }
    }

    private void requireAttachments(List<MultipartFile> attachments) {
        if (attachments == null || attachments.isEmpty()) {
            throw new IllegalArgumentException("At least one photo or video attachment is required.");
        }
        boolean hasFile = attachments.stream().anyMatch(file -> file != null && !file.isEmpty());
        if (!hasFile) {
            throw new IllegalArgumentException("At least one photo or video attachment is required.");
        }
    }

    private void applyCoordinates(Incident incident, Double latitude, Double longitude) {
        RwandaGeoUtil.applyIncidentCoordinates(incident, latitude, longitude);
    }

    private IncidentPriority derivePriority(Integer affectedCustomers, String incidentType) {
        String normalizedType = incidentType.toLowerCase(Locale.ROOT);
        if (affectedCustomers >= 300 || normalizedType.contains("transformer")) {
            return IncidentPriority.CRITICAL;
        }
        if (affectedCustomers >= 120 || normalizedType.contains("outage")) {
            return IncidentPriority.HIGH;
        }
        if (affectedCustomers >= 40) {
            return IncidentPriority.MEDIUM;
        }
        return IncidentPriority.LOW;
    }

    private String generateReferenceNumber(String reporterEmail) {
        if (reporterEmail == null || reporterEmail.isBlank()) {
            return "INC-" + (incidentRepository.count() + 1);
        }
        long existingReports = incidentRepository.countByReporterEmailIgnoreCase(reporterEmail);
        return "INC-" + (existingReports + 1);
    }

    private String trimOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String trimOptionalLowercase(String value) {
        String trimmed = trimOptional(value);
        return trimmed == null ? null : trimmed.toLowerCase(Locale.ROOT);
    }
}
