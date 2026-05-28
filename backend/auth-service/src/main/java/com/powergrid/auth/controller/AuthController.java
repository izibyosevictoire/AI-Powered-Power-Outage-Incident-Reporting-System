package com.powergrid.auth.controller;

import com.powergrid.auth.dto.AuthResponse;
import com.powergrid.auth.dto.ContactRequest;
import com.powergrid.auth.dto.LoginRequest;
import com.powergrid.auth.dto.RegisterRequest;
import com.powergrid.auth.service.AuthService;
import com.powergrid.auth.service.ContactService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final ContactService contactService;

    public AuthController(AuthService authService, ContactService contactService) {
        this.authService = authService;
        this.contactService = contactService;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP", "service", "auth-service");
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/contact")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> contact(@Valid @RequestBody ContactRequest request) {
        return contactService.submitContact(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/verify-email")
    public Map<String, String> verifyEmail(@RequestBody Map<String, String> payload) {
        return authService.verifyEmailCode(payload);
    }

    @PostMapping("/resend-verification")
    public Map<String, String> resendVerification(@RequestBody Map<String, String> payload) {
        return authService.resendVerificationCode(payload);
    }

    @PostMapping("/forgot-password/request")
    public Map<String, String> requestPasswordReset(@RequestBody Map<String, String> payload) {
        return authService.requestPasswordReset(payload);
    }

    @PostMapping("/forgot-password/reset")
    public Map<String, String> resetPassword(@RequestBody Map<String, String> payload) {
        return authService.resetPasswordWithOtp(payload);
    }

    @GetMapping("/users")
    public List<Map<String, String>> users() {
        return authService.listUsers();
    }

    @GetMapping("/access-control")
    public Map<String, Object> accessControl() {
        return authService.accessControlData();
    }

    @GetMapping("/security-audit")
    public Map<String, Object> securityAudit() {
        return authService.securityAuditData();
    }

    @GetMapping("/settings")
    public Map<String, Object> settings(@RequestHeader(value = "X-User-Email", required = false) String requesterEmail) {
        return authService.getSettings(requesterEmail);
    }

    @PatchMapping("/settings/profile")
    public Map<String, Object> updateSettingsProfile(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestBody Map<String, String> payload
    ) {
        return authService.updateSettingsProfile(requesterEmail, payload);
    }

    @PatchMapping("/settings/preferences")
    public Map<String, Object> updateSettingsPreferences(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestBody Map<String, Object> payload
    ) {
        return authService.updateSettingsPreferences(requesterEmail, payload);
    }

    @PostMapping("/settings/password")
    public Map<String, String> updatePassword(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestBody Map<String, String> payload
    ) {
        return authService.updatePassword(requesterEmail, payload);
    }

    @GetMapping("/settings/audit")
    public List<Map<String, String>> settingsAudit(@RequestHeader(value = "X-User-Email", required = false) String requesterEmail) {
        return authService.getSettingsAuditLog(requesterEmail);
    }
}
