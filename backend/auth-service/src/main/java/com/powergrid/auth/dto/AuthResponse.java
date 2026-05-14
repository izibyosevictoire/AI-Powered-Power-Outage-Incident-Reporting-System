package com.powergrid.auth.dto;

import com.powergrid.auth.model.UserRole;

import java.util.UUID;

public class AuthResponse {
    private UUID userId;
    private String fullName;
    private String email;
    private UserRole role;

    public AuthResponse(UUID userId, String fullName, String email, UserRole role) {
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.role = role;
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
}
