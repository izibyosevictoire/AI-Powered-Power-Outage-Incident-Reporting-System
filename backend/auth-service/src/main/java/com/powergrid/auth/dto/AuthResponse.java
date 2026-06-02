package com.powergrid.auth.dto;

import com.powergrid.auth.model.UserRole;

import java.util.List;
import java.util.UUID;

public class AuthResponse {
    private UUID userId;
    private String fullName;
    private String email;
    private UserRole role;
    private String phone;
    private String department;
    private String region;
    private Boolean emailVerified;
    private Boolean mustChangePassword;
    private List<String> permissions;

    public AuthResponse(
            UUID userId,
            String fullName,
            String email,
            UserRole role,
            String phone,
            String department,
            String region,
            Boolean emailVerified,
            Boolean mustChangePassword,
            List<String> permissions
    ) {
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
        this.phone = phone;
        this.department = department;
        this.region = region;
        this.emailVerified = emailVerified;
        this.mustChangePassword = mustChangePassword;
        this.permissions = permissions;
    }

    public List<String> getPermissions() {
        return permissions;
    }

    public void setPermissions(List<String> permissions) {
        this.permissions = permissions;
    }

    public Boolean getMustChangePassword() {
        return mustChangePassword;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public UserRole getRole() {
        return role;
    }

    public String getPhone() {
        return phone;
    }

    public String getDepartment() {
        return department;
    }

    public String getRegion() {
        return region;
    }

    public Boolean getEmailVerified() {
        return emailVerified;
    }
}
