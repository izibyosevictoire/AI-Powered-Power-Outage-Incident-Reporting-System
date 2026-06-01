package com.powergrid.incident.repository;

import com.powergrid.incident.model.FieldTeam;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface FieldTeamRepository extends JpaRepository<FieldTeam, UUID> {
    Optional<FieldTeam> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);
}
