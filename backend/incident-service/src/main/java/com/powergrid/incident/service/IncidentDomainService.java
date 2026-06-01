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
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Comparator;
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
                .sorted(Comparator.comparing(Incident::getReferenceNumber).reversed())
                .toList();
        return incidentAccessService.filterForRequester(incidents, requesterEmail, requesterRole);
    }

    public Incident getByReference(String referenceNumber, String requesterEmail, String requesterRole) {
        Incident incident = findByReference(referenceNumber);
        incidentAccessService.ensureCanViewIncident(incident, requesterEmail, requesterRole);
        return incident;
    }

    public Incident create(CreateIncidentRequest request) {
        return create(request, List.of());
    }

    public Incident create(CreateIncidentRequest request, List<MultipartFile> attachments) {
        validateDescription(request.getDescription());
        requireAttachments(attachments);

        Incident incident = new Incident();
        String reference = generateReferenceNumber();
        incident.setReferenceNumber(reference);
        incident.setIncidentType(request.getIncidentType().trim());
        incident.setLocation(request.getLocation().trim());
        incident.setDistrict(trimOptional(request.getDistrict()));
        incident.setDescription(request.getDescription().trim());
        incident.setOccurredAt(request.getOccurredAt());
        incident.setAffectedCustomers(request.getAffectedCustomers());
        incident.setReporterName(trimOptional(request.getReporterName()));
        incident.setReporterEmail(trimOptionalLowercase(request.getReporterEmail()));
        applyCoordinates(incident, request.getLatitude(), request.getLongitude());
        incident.setPriority(derivePriority(request.getAffectedCustomers(), request.getIncidentType()));
        incident.setStatus(IncidentStatus.REPORTED);
        incident.setAssignedTeam("Unassigned");
        incident.setAttachmentUrls(storeAttachments(reference, attachments));
        return incidentRepository.save(incident);
    }

    public Incident updateStatus(String referenceNumber, UpdateIncidentStatusRequest request, String requesterRole) {
        incidentAccessService.ensureCanUpdateStatus(requesterRole);
        Incident incident = findByReference(referenceNumber);
        incident.setStatus(request.getStatus());
        return incidentRepository.save(incident);
    }

    public Incident assignTeam(String referenceNumber, AssignIncidentRequest request) {
        Incident incident = findByReference(referenceNumber);
        incident.setAssignedTeam(request.getTeamName().trim());
        if (incident.getStatus() == IncidentStatus.REPORTED || incident.getStatus() == IncidentStatus.VERIFIED) {
            incident.setStatus(IncidentStatus.ASSIGNED);
        }
        return incidentRepository.save(incident);
    }

    public Incident deleteAttachment(String referenceNumber, String filename) {
        Incident incident = findByReference(referenceNumber);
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

    private Incident findByReference(String referenceNumber) {
        return incidentRepository.findByReferenceNumber(referenceNumber)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + referenceNumber));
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

    private String generateReferenceNumber() {
        String datePart = OffsetDateTime.now(ZoneOffset.UTC).format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        int suffix = (int) (Math.random() * 9000) + 1000;
        return "INC-" + datePart + "-" + suffix;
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
