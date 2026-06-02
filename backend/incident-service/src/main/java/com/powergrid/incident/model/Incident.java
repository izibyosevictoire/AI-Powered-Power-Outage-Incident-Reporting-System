package com.powergrid.incident.model;

import jakarta.persistence.Column;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Entity;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(
        name = "incidents",
        uniqueConstraints = @UniqueConstraint(columnNames = {"reporter_email", "reference_number"})
)
public class Incident {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 30)
    private String referenceNumber;

    @Column(nullable = false, length = 80)
    private String incidentType;

    @Column(nullable = false, length = 200)
    private String location;

    @Column(length = 120)
    private String district;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private IncidentPriority priority;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private IncidentStatus status;

    @Column(nullable = false)
    private OffsetDateTime occurredAt;

    @Column(nullable = false, length = 2000)
    private String description;

    @Column(length = 180)
    private String assignedTeam;

    @Column(nullable = false)
    private Integer affectedCustomers;

    @Column(length = 120)
    private String reporterName;

    @Column(length = 180)
    private String reporterEmail;

    private Double latitude;

    private Double longitude;

    @ElementCollection
    @CollectionTable(name = "incident_attachments", joinColumns = @JoinColumn(name = "incident_id"))
    @Column(name = "attachment_url", length = 600)
    private List<String> attachmentUrls = new ArrayList<>();

    @Column(nullable = false)
    private OffsetDateTime createdAt;

    @Column(nullable = false)
    private OffsetDateTime updatedAt;

    @Column(nullable = false)
    private boolean customerConfirmationRequired = false;

    private OffsetDateTime customerConfirmedAt;
    private OffsetDateTime customerDeclinedAt;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private IncidentStatus statusBeforeConfirmation;

    @PrePersist
    void onCreate() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public UUID getId() {
        return id;
    }

    public String getReferenceNumber() {
        return referenceNumber;
    }

    public void setReferenceNumber(String referenceNumber) {
        this.referenceNumber = referenceNumber;
    }

    public String getIncidentType() {
        return incidentType;
    }

    public void setIncidentType(String incidentType) {
        this.incidentType = incidentType;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getDistrict() {
        return district;
    }

    public void setDistrict(String district) {
        this.district = district;
    }

    public IncidentPriority getPriority() {
        return priority;
    }

    public void setPriority(IncidentPriority priority) {
        this.priority = priority;
    }

    public IncidentStatus getStatus() {
        return status;
    }

    public void setStatus(IncidentStatus status) {
        this.status = status;
    }

    public OffsetDateTime getOccurredAt() {
        return occurredAt;
    }

    public void setOccurredAt(OffsetDateTime occurredAt) {
        this.occurredAt = occurredAt;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getAssignedTeam() {
        return assignedTeam;
    }

    public void setAssignedTeam(String assignedTeam) {
        this.assignedTeam = assignedTeam;
    }

    public Integer getAffectedCustomers() {
        return affectedCustomers;
    }

    public void setAffectedCustomers(Integer affectedCustomers) {
        this.affectedCustomers = affectedCustomers;
    }

    public String getReporterName() {
        return reporterName;
    }

    public void setReporterName(String reporterName) {
        this.reporterName = reporterName;
    }

    public String getReporterEmail() {
        return reporterEmail;
    }

    public void setReporterEmail(String reporterEmail) {
        this.reporterEmail = reporterEmail;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public List<String> getAttachmentUrls() {
        return attachmentUrls;
    }

    public void setAttachmentUrls(List<String> attachmentUrls) {
        this.attachmentUrls = attachmentUrls == null ? new ArrayList<>() : new ArrayList<>(attachmentUrls);
    }

    public boolean isCustomerConfirmationRequired() {
        return customerConfirmationRequired;
    }

    public void setCustomerConfirmationRequired(boolean customerConfirmationRequired) {
        this.customerConfirmationRequired = customerConfirmationRequired;
    }

    public OffsetDateTime getCustomerConfirmedAt() {
        return customerConfirmedAt;
    }

    public void setCustomerConfirmedAt(OffsetDateTime customerConfirmedAt) {
        this.customerConfirmedAt = customerConfirmedAt;
    }

    public OffsetDateTime getCustomerDeclinedAt() {
        return customerDeclinedAt;
    }

    public void setCustomerDeclinedAt(OffsetDateTime customerDeclinedAt) {
        this.customerDeclinedAt = customerDeclinedAt;
    }

    public IncidentStatus getStatusBeforeConfirmation() {
        return statusBeforeConfirmation;
    }

    public void setStatusBeforeConfirmation(IncidentStatus statusBeforeConfirmation) {
        this.statusBeforeConfirmation = statusBeforeConfirmation;
    }
}
