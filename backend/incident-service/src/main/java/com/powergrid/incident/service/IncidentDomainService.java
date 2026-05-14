package com.powergrid.incident.service;

import com.powergrid.incident.dto.AssignIncidentRequest;
import com.powergrid.incident.dto.CreateIncidentRequest;
import com.powergrid.incident.dto.UpdateIncidentStatusRequest;
import com.powergrid.incident.model.Incident;
import com.powergrid.incident.model.IncidentPriority;
import com.powergrid.incident.model.IncidentStatus;
import com.powergrid.incident.repository.IncidentRepository;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Comparator;

@Service
public class IncidentDomainService {

    private final IncidentRepository incidentRepository;

    public IncidentDomainService(IncidentRepository incidentRepository) {
        this.incidentRepository = incidentRepository;
    }

    public List<Incident> listAll() {
        return incidentRepository.findAll().stream()
                .sorted(Comparator.comparing(Incident::getReferenceNumber).reversed())
                .toList();
    }

    public Incident getByReference(String referenceNumber) {
        return findByReference(referenceNumber);
    }

    public Incident create(CreateIncidentRequest request) {
        Incident incident = new Incident();
        incident.setReferenceNumber(generateReferenceNumber());
        incident.setIncidentType(request.getIncidentType().trim());
        incident.setLocation(request.getLocation().trim());
        incident.setDistrict(trimOptional(request.getDistrict()));
        incident.setDescription(request.getDescription().trim());
        incident.setOccurredAt(request.getOccurredAt());
        incident.setAffectedCustomers(request.getAffectedCustomers());
        incident.setReporterName(trimOptional(request.getReporterName()));
        incident.setReporterEmail(trimOptionalLowercase(request.getReporterEmail()));
        incident.setPriority(derivePriority(request.getAffectedCustomers(), request.getIncidentType()));
        incident.setStatus(IncidentStatus.REPORTED);
        incident.setAssignedTeam("Unassigned");
        return incidentRepository.save(incident);
    }

    public Incident updateStatus(String referenceNumber, UpdateIncidentStatusRequest request) {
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

    private Incident findByReference(String referenceNumber) {
        return incidentRepository.findByReferenceNumber(referenceNumber)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + referenceNumber));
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
