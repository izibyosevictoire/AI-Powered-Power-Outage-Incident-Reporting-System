package com.powergrid.incident.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public class CreateIncidentRequest {

    @NotBlank
    @Size(max = 80)
    private String incidentType;

    @NotBlank
    @Size(max = 200)
    private String location;

    @Size(max = 120)
    private String district;

    @NotBlank
    @Size(max = 2000)
    private String description;

    @NotNull
    private OffsetDateTime occurredAt;

    @NotNull
    @Min(0)
    @Max(1_000_000)
    private Integer affectedCustomers;

    @Size(max = 120)
    private String reporterName;

    @Email
    @Size(max = 180)
    private String reporterEmail;

    private Double latitude;

    private Double longitude;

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

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public OffsetDateTime getOccurredAt() {
        return occurredAt;
    }

    public void setOccurredAt(OffsetDateTime occurredAt) {
        this.occurredAt = occurredAt;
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
}
