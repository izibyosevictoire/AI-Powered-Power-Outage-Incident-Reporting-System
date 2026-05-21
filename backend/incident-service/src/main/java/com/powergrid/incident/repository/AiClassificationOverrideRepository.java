package com.powergrid.incident.repository;

import com.powergrid.incident.model.AiClassificationOverride;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AiClassificationOverrideRepository extends JpaRepository<AiClassificationOverride, UUID> {
    Optional<AiClassificationOverride> findByIncidentReference(String incidentReference);

    void deleteByIncidentReference(String incidentReference);
}
