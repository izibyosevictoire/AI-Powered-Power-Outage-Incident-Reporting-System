package com.powergrid.incident.controller;

import com.powergrid.incident.dto.AssignIncidentRequest;
import com.powergrid.incident.dto.CreateIncidentRequest;
import com.powergrid.incident.dto.UpdateIncidentStatusRequest;
import com.powergrid.incident.model.Incident;
import com.powergrid.incident.service.IncidentDomainService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/incidents")
public class IncidentController {

    private final IncidentDomainService incidentDomainService;

    public IncidentController(IncidentDomainService incidentDomainService) {
        this.incidentDomainService = incidentDomainService;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "service", "incident-service");
    }

    @GetMapping
    public List<Incident> listIncidents() {
        return incidentDomainService.listAll();
    }

    @GetMapping("/{referenceNumber}")
    public Incident getIncident(@PathVariable String referenceNumber) {
        return incidentDomainService.getByReference(referenceNumber);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incident createIncident(@Valid @RequestBody CreateIncidentRequest request) {
        return incidentDomainService.create(request);
    }

    @PatchMapping("/{referenceNumber}/status")
    public Incident updateStatus(
            @PathVariable String referenceNumber,
            @Valid @RequestBody UpdateIncidentStatusRequest request
    ) {
        return incidentDomainService.updateStatus(referenceNumber, request);
    }

    @PatchMapping("/{referenceNumber}/assign")
    public Incident assignTeam(
            @PathVariable String referenceNumber,
            @Valid @RequestBody AssignIncidentRequest request
    ) {
        return incidentDomainService.assignTeam(referenceNumber, request);
    }
}
