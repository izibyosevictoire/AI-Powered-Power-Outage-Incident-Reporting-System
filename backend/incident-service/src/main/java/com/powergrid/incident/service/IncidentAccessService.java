package com.powergrid.incident.service;

import com.powergrid.incident.model.Incident;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;

@Service
public class IncidentAccessService {

    public boolean isCustomer(String requesterRole) {
        if (requesterRole == null || requesterRole.isBlank()) {
            return false;
        }
        String normalized = requesterRole.trim().toLowerCase(Locale.ROOT);
        return normalized.equals("customer");
    }

    public void ensureCanUpdateStatus(String requesterRole) {
        if (requesterRole == null || requesterRole.isBlank()) {
            throw new SecurityException("Unauthorized: missing requester identity.");
        }
        String normalized = requesterRole.trim().toLowerCase(Locale.ROOT);
        if (isCustomer(requesterRole)) {
            throw new SecurityException("Forbidden: customers can track incidents but cannot update status.");
        }
        if (normalized.equals("supervisor")) {
            throw new SecurityException("Forbidden: supervisors can assign teams but cannot update incident status.");
        }
    }

    public void ensureCanConfirmResolution(Incident incident, String requesterEmail, String requesterRole) {
        if (!isCustomer(requesterRole)) {
            throw new SecurityException("Forbidden: only the reporting customer can confirm restoration.");
        }
        if (requesterEmail == null || requesterEmail.isBlank()) {
            throw new SecurityException("Unauthorized: missing requester identity.");
        }
        String reporterEmail = incident.getReporterEmail() == null ? "" : incident.getReporterEmail().trim().toLowerCase(Locale.ROOT);
        String requester = requesterEmail.trim().toLowerCase(Locale.ROOT);
        if (reporterEmail.isBlank() || !reporterEmail.equals(requester)) {
            throw new SecurityException("Forbidden: you can only confirm your own reported incidents.");
        }
    }

    public void ensureCanViewIncident(Incident incident, String requesterEmail, String requesterRole) {
        if (!isCustomer(requesterRole)) {
            return;
        }
        if (requesterEmail == null || requesterEmail.isBlank()) {
            throw new SecurityException("Unauthorized: missing requester identity.");
        }
        String reporterEmail = incident.getReporterEmail() == null ? "" : incident.getReporterEmail().trim().toLowerCase(Locale.ROOT);
        String requester = requesterEmail.trim().toLowerCase(Locale.ROOT);
        if (reporterEmail.isBlank() || !reporterEmail.equals(requester)) {
            throw new SecurityException("Forbidden: you can only track your own reported incidents.");
        }
    }

    public List<Incident> filterForRequester(List<Incident> incidents, String requesterEmail, String requesterRole) {
        if (!isCustomer(requesterRole)) {
            return incidents;
        }
        if (requesterEmail == null || requesterEmail.isBlank()) {
            return List.of();
        }
        String requester = requesterEmail.trim().toLowerCase(Locale.ROOT);
        return incidents.stream()
                .filter(incident -> {
                    String reporterEmail = incident.getReporterEmail() == null
                            ? ""
                            : incident.getReporterEmail().trim().toLowerCase(Locale.ROOT);
                    return reporterEmail.equals(requester);
                })
                .toList();
    }
}
