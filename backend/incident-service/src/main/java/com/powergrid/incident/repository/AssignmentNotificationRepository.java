package com.powergrid.incident.repository;

import com.powergrid.incident.model.AssignmentNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AssignmentNotificationRepository extends JpaRepository<AssignmentNotification, UUID> {
    List<AssignmentNotification> findTop30ByTechnicianEmailIgnoreCaseOrderByCreatedAtDesc(String technicianEmail);
}
