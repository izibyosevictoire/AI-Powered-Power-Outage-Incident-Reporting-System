package com.powergrid.incident.repository;

import com.powergrid.incident.model.DispatchRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DispatchRecordRepository extends JpaRepository<DispatchRecord, UUID> {
    List<DispatchRecord> findTop50ByOrderByDispatchedAtDesc();
}
