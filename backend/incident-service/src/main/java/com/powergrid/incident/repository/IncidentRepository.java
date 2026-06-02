package com.powergrid.incident.repository;

import com.powergrid.incident.model.Incident;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IncidentRepository extends JpaRepository<Incident, UUID> {
    Optional<Incident> findByReferenceNumber(String referenceNumber);

    Optional<Incident> findByReferenceNumberAndReporterEmailIgnoreCase(String referenceNumber, String reporterEmail);

    List<Incident> findAllByReferenceNumber(String referenceNumber);

    long countByReporterEmailIgnoreCase(String reporterEmail);
}
