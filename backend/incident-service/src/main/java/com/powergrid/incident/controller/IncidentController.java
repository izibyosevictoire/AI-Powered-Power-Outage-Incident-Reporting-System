package com.powergrid.incident.controller;

import com.powergrid.incident.dto.AssignIncidentRequest;
import com.powergrid.incident.dto.CreateIncidentRequest;
import com.powergrid.incident.dto.UpdateIncidentStatusRequest;
import com.powergrid.incident.model.Incident;
import com.powergrid.incident.service.IncidentDomainService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/incidents")
public class IncidentController {

    private final IncidentDomainService incidentDomainService;
    private final Path attachmentsDir;

    public IncidentController(
            IncidentDomainService incidentDomainService,
            @Value("${app.incident.attachments-dir:uploads/incident-attachments}") String attachmentsDir
    ) {
        this.incidentDomainService = incidentDomainService;
        this.attachmentsDir = Path.of(attachmentsDir).toAbsolutePath().normalize();
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "service", "incident-service");
    }

    @GetMapping
    public List<Incident> listIncidents(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return incidentDomainService.listAll(requesterEmail, requesterRole);
    }

    @GetMapping("/{referenceNumber}")
    public Incident getIncident(
            @PathVariable String referenceNumber,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return incidentDomainService.getByReference(referenceNumber, requesterEmail, requesterRole);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Incident createIncident(@Valid @RequestBody CreateIncidentRequest request) {
        return incidentDomainService.create(request);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Incident createIncidentWithAttachments(
            @Valid @RequestPart("payload") CreateIncidentRequest request,
            @RequestPart(value = "attachments", required = false) List<MultipartFile> attachments
    ) {
        return incidentDomainService.create(request, attachments == null ? List.of() : attachments);
    }

    @GetMapping("/attachments/{filename:.+}")
    public ResponseEntity<Resource> readAttachment(@PathVariable String filename) throws MalformedURLException {
        Path filePath = attachmentsDir.resolve(filename).normalize();
        if (!filePath.startsWith(attachmentsDir) || !Files.exists(filePath)) {
            throw new IllegalArgumentException("Attachment not found.");
        }
        Resource resource = new UrlResource(filePath.toUri());
        String contentType;
        try {
            contentType = Files.probeContentType(filePath);
        } catch (Exception ignored) {
            contentType = null;
        }
        MediaType mediaType = contentType == null ? MediaType.APPLICATION_OCTET_STREAM : MediaType.parseMediaType(contentType);
        return ResponseEntity.ok()
                .contentType(mediaType)
                .body(resource);
    }

    @PatchMapping("/{referenceNumber}/status")
    public Incident updateStatus(
            @PathVariable String referenceNumber,
            @Valid @RequestBody UpdateIncidentStatusRequest request,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return incidentDomainService.updateStatus(referenceNumber, request, requesterRole);
    }

    @PatchMapping("/{referenceNumber}/confirm")
    public Incident confirmResolution(
            @PathVariable String referenceNumber,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return incidentDomainService.confirmResolution(referenceNumber, requesterEmail, requesterRole);
    }

    @PatchMapping("/{referenceNumber}/confirm/decline")
    public Incident declineResolution(
            @PathVariable String referenceNumber,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return incidentDomainService.declineResolution(referenceNumber, requesterEmail, requesterRole);
    }

    @PatchMapping("/{referenceNumber}/assign")
    public Incident assignTeam(
            @PathVariable String referenceNumber,
            @Valid @RequestBody AssignIncidentRequest request
    ) {
        return incidentDomainService.assignTeam(referenceNumber, request);
    }

    @DeleteMapping("/{referenceNumber}/attachments/{filename:.+}")
    public Incident deleteAttachment(
            @PathVariable String referenceNumber,
            @PathVariable String filename
    ) {
        return incidentDomainService.deleteAttachment(referenceNumber, filename);
    }
}
