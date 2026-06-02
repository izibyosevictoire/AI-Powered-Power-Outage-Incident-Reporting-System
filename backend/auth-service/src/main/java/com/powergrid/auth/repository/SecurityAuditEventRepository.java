package com.powergrid.auth.repository;

import com.powergrid.auth.model.SecurityAuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SecurityAuditEventRepository extends JpaRepository<SecurityAuditEvent, UUID> {

    @Query(
            value = """
                    SELECT MAX(CAST(SUBSTRING(event_code FROM 5) AS BIGINT))
                    FROM security_audit_events
                    WHERE event_code LIKE 'AUD-%'
                    """,
            nativeQuery = true
    )
    Optional<Long> findMaxAuditNumber();
    List<SecurityAuditEvent> findTop200ByOrderByOccurredAtDesc();

    long countByActionContainingIgnoreCaseAndOccurredAtAfter(String actionFragment, OffsetDateTime since);

    long countBySeverityIgnoreCaseAndOccurredAtAfter(String severity, OffsetDateTime since);
}
