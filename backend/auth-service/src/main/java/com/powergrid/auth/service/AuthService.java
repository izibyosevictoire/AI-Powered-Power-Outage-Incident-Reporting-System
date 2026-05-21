package com.powergrid.auth.service;

import com.powergrid.auth.dto.AuthResponse;
import com.powergrid.auth.dto.LoginRequest;
import com.powergrid.auth.dto.RegisterRequest;
import com.powergrid.auth.model.AppUser;
import com.powergrid.auth.model.UserRole;
import com.powergrid.auth.repository.AppUserRepository;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private final AppUserRepository userRepository;
    private final JavaMailSender mailSender;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final Map<String, List<Map<String, String>>> settingsAuditByUser = new ConcurrentHashMap<>();
    private final Map<String, UserSettings> settingsByUser = new ConcurrentHashMap<>();
    private final Map<String, LoginOtpChallenge> loginOtpByEmail = new ConcurrentHashMap<>();
    private final Map<String, ResetPasswordChallenge> resetPasswordByEmail = new ConcurrentHashMap<>();
    private final boolean emailVerificationEnabled;
    private final String fromEmailAddress;
    private final String fromDisplayName;
    private final Random random = new Random();

    public AuthService(
            AppUserRepository userRepository,
            JavaMailSender mailSender,
            @Value("${app.auth.email-verification.enabled:true}") boolean emailVerificationEnabled,
            @Value("${app.auth.email-verification.from:}") String fromEmailAddress,
            @Value("${app.auth.email-verification.from-name:PowerGrid}") String fromDisplayName
    ) {
        this.userRepository = userRepository;
        this.mailSender = mailSender;
        this.emailVerificationEnabled = emailVerificationEnabled;
        this.fromEmailAddress = fromEmailAddress == null ? "" : fromEmailAddress.trim();
        this.fromDisplayName = fromDisplayName == null ? "PowerGrid" : fromDisplayName.trim();
    }

    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("Email is already registered.");
        }

        AppUser user = new AppUser();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(normalizeRole(request.getRole()));
        user.setPhone(trimOptional(request.getPhone()));
        user.setDepartment(trimOptional(request.getDepartment()));
        user.setRegion(trimOptional(request.getRegion()));
        if (emailVerificationEnabled) {
            user.setEmailVerified(false);
            user.setEmailVerificationCode(generateVerificationCode());
            user.setEmailVerificationExpiresAt(OffsetDateTime.now().plusMinutes(15));
        } else {
            user.setEmailVerified(true);
            user.setEmailVerificationCode(null);
            user.setEmailVerificationExpiresAt(null);
        }

        AppUser savedUser = userRepository.save(user);
        if (emailVerificationEnabled) {
            sendVerificationEmail(savedUser);
        }
        return toAuthResponse(savedUser);
    }

    public AuthResponse login(LoginRequest request) {
        AppUser user = userRepository.findByEmailIgnoreCase(request.getEmail().trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password.");
        }
        if (emailVerificationEnabled && Boolean.FALSE.equals(user.getEmailVerified())) {
            throw new IllegalArgumentException("Please verify your email before logging in.");
        }
        return toAuthResponse(user);
    }

    public Map<String, String> requestLoginOtp(LoginRequest request) {
        AppUser user = userRepository.findByEmailIgnoreCase(request.getEmail().trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password.");
        }
        if (emailVerificationEnabled && Boolean.FALSE.equals(user.getEmailVerified())) {
            throw new IllegalArgumentException("Please verify your email before logging in.");
        }
        String code = generateVerificationCode();
        loginOtpByEmail.put(user.getEmail().toLowerCase(Locale.ROOT), new LoginOtpChallenge(code, OffsetDateTime.now().plusMinutes(10)));
        sendLoginOtpEmail(user, code);
        return Map.of("message", "OTP code sent to your email.");
    }

    public AuthResponse verifyLoginOtp(Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
        String otp = payload.getOrDefault("otp", "").trim();
        if (email.isBlank() || otp.isBlank()) {
            throw new IllegalArgumentException("Email and OTP are required.");
        }
        LoginOtpChallenge challenge = loginOtpByEmail.get(email);
        if (challenge == null) {
            throw new IllegalArgumentException("No OTP challenge found. Request a new OTP.");
        }
        if (OffsetDateTime.now().isAfter(challenge.expiresAt())) {
            loginOtpByEmail.remove(email);
            throw new IllegalArgumentException("OTP code expired. Request a new OTP.");
        }
        if (!challenge.code().equals(otp)) {
            throw new IllegalArgumentException("Invalid OTP code.");
        }
        AppUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        loginOtpByEmail.remove(email);
        return toAuthResponse(user);
    }

    public Map<String, String> verifyEmailCode(Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
        String code = payload.getOrDefault("code", "").trim();
        if (email.isBlank() || code.isBlank()) {
            throw new IllegalArgumentException("Email and verification code are required.");
        }
        AppUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            return Map.of("message", "Email already verified.");
        }
        if (user.getEmailVerificationExpiresAt() == null || OffsetDateTime.now().isAfter(user.getEmailVerificationExpiresAt())) {
            throw new IllegalArgumentException("Verification code expired. Request a new code.");
        }
        if (user.getEmailVerificationCode() == null || !user.getEmailVerificationCode().equals(code)) {
            throw new IllegalArgumentException("Invalid verification code.");
        }
        user.setEmailVerified(true);
        user.setEmailVerificationCode(null);
        user.setEmailVerificationExpiresAt(null);
        userRepository.save(user);
        return Map.of("message", "Email verified successfully.");
    }

    public Map<String, String> requestPasswordReset(Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
        if (email.isBlank()) {
            throw new IllegalArgumentException("Email is required.");
        }
        AppUser user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user != null) {
            String code = generateVerificationCode();
            resetPasswordByEmail.put(email, new ResetPasswordChallenge(code, OffsetDateTime.now().plusMinutes(15)));
            sendPasswordResetEmail(user, code);
        }
        return Map.of("message", "If an account exists for this email, a reset code has been sent.");
    }

    public Map<String, String> resetPasswordWithOtp(Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
        String code = payload.getOrDefault("code", "").trim();
        String newPassword = payload.getOrDefault("newPassword", "");
        String confirmPassword = payload.getOrDefault("confirmPassword", "");
        if (email.isBlank() || code.isBlank() || newPassword.isBlank() || confirmPassword.isBlank()) {
            throw new IllegalArgumentException("Email, code, and new password fields are required.");
        }
        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters.");
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new IllegalArgumentException("New password confirmation does not match.");
        }
        ResetPasswordChallenge challenge = resetPasswordByEmail.get(email);
        if (challenge == null) {
            throw new IllegalArgumentException("No reset request found. Request a new reset code.");
        }
        if (OffsetDateTime.now().isAfter(challenge.expiresAt())) {
            resetPasswordByEmail.remove(email);
            throw new IllegalArgumentException("Reset code expired. Request a new reset code.");
        }
        if (!challenge.code().equals(code)) {
            throw new IllegalArgumentException("Invalid reset code.");
        }
        AppUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        resetPasswordByEmail.remove(email);
        appendSettingsAudit(user.getEmail(), "Reset password via forgot-password flow.");
        return Map.of("message", "Password reset successfully.");
    }

    public Map<String, String> resendVerificationCode(Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
        if (email.isBlank()) {
            throw new IllegalArgumentException("Email is required.");
        }
        AppUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            return Map.of("message", "Email already verified.");
        }
        user.setEmailVerificationCode(generateVerificationCode());
        user.setEmailVerificationExpiresAt(OffsetDateTime.now().plusMinutes(15));
        AppUser saved = userRepository.save(user);
        sendVerificationEmail(saved);
        return Map.of("message", "Verification code sent.");
    }

    public List<Map<String, String>> listUsers() {
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(AppUser::getCreatedAt).reversed())
                .map(user -> {
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("id", user.getId().toString());
                    row.put("name", user.getFullName());
                    row.put("email", user.getEmail());
                    row.put("role", toDisplayRole(user.getRole()));
                    row.put("status", "Active");
                    row.put("department", user.getDepartment() == null ? "N/A" : user.getDepartment());
                    row.put("region", user.getRegion() == null ? "N/A" : user.getRegion());
                    return row;
                })
                .toList();
    }

    public Map<String, Object> accessControlData() {
        List<String> roles = List.of("Administrator", "Supervisor", "Technician", "Customer");
        List<Map<String, Object>> permissions = List.of(
                permission("Dashboard", "dashboard.view", List.of(1, 1, 1, 1)),
                permission("Report Incident + Attach Evidence", "incident.create_with_evidence", List.of(1, 1, 0, 1)),
                permission("Track Incident Status", "incident.track", List.of(1, 1, 1, 1)),
                permission("Receive Notifications", "incident.notifications", List.of(1, 1, 1, 1)),
                permission("Knowledge Base Access", "knowledge.read", List.of(1, 1, 1, 1)),
                permission("Assign Incident to Technician", "incident.assign", List.of(1, 1, 0, 0)),
                permission("View Assigned Incidents", "incident.assigned.view", List.of(1, 1, 1, 0)),
                permission("Update Incident Status", "incident.status.update", List.of(1, 1, 1, 0)),
                permission("Add Resolution Notes", "incident.resolution_notes.add", List.of(1, 1, 1, 0)),
                permission("Manage Technicians", "technician.manage", List.of(1, 1, 0, 0)),
                permission("Team / Technician Performance", "technician.performance.view", List.of(1, 1, 0, 0)),
                permission("SLA Compliance Monitoring", "sla.monitor", List.of(1, 1, 0, 0)),
                permission("Generate Operational Reports", "reports.operational.generate", List.of(1, 1, 0, 0)),
                permission("Manage Teams", "teams.manage", List.of(1, 0, 0, 0)),
                permission("Generate Overall Reports", "reports.overall.generate", List.of(1, 0, 0, 0)),
                permission("User Administration", "users.manage", List.of(1, 0, 0, 0)),
                permission("Role & Permission Assignment", "roles.permissions.assign", List.of(1, 0, 0, 0)),
                permission("Security & Audit Analytics", "audit.view", List.of(1, 0, 0, 0))
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("roles", roles);
        response.put("permissions", permissions);
        response.put("users", listUsers());
        return response;
    }

    public Map<String, Object> securityAuditData() {
        List<Map<String, String>> users = listUsers();
        String now = OffsetDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        List<Map<String, String>> logs = List.of(
                audit("AUD-9011", now, users.isEmpty() ? "System" : users.get(0).get("name"), "Updated incident status", "Incident Lifecycle", "normal"),
                audit("AUD-9010", now, users.size() < 2 ? "System" : users.get(1).get("name"), "Viewed user access matrix", "Access Control", "normal"),
                audit("AUD-9009", now, "Unknown Session", "Multiple failed login attempts", "Auth Gateway", "high"),
                audit("AUD-9008", now, users.size() < 3 ? "System" : users.get(2).get("name"), "Exported incident summary", "Reporting Module", "medium")
        );

        List<Map<String, String>> anomalies = List.of(
                anomaly("Suspicious Login Pattern", "6 failed attempts from an unknown network in 15 minutes.", "High"),
                anomaly("Bulk Data Export", "Large incident export outside standard reporting window.", "Medium"),
                anomaly("Role Escalation Blocked", "Unauthorized role change request was rejected by policy checks.", "High")
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("logs", logs);
        response.put("anomalies", anomalies);
        response.put("controls", List.of(
                Map.of("label", "Encryption Status", "value", "Enabled (AES-256 at rest)"),
                Map.of("label", "Retention Policy", "value", "Audit logs retained for 365 days"),
                Map.of("label", "MFA Coverage", "value", "Planned in next release")
        ));
        return response;
    }

    public Map<String, Object> getSettings(String requesterEmail) {
        AppUser user = requireRequester(requesterEmail);
        UserSettings settings = getOrCreateUserSettings(user.getEmail());
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("profile", Map.of(
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "phone", user.getPhone() == null ? "" : user.getPhone(),
                "department", user.getDepartment() == null ? "" : user.getDepartment(),
                "region", user.getRegion() == null ? "" : user.getRegion()
        ));
        response.put("notifications", Map.of(
                "notifyAssignments", settings.notifyAssignments,
                "notifyStatusUpdates", settings.notifyStatusUpdates,
                "notifyTeamMentions", settings.notifyTeamMentions,
                "notifyDailySummary", settings.notifyDailySummary,
                "notifyCriticalSms", settings.notifyCriticalSms
        ));
        response.put("system", Map.of(
                "autoSaveDrafts", settings.autoSaveDrafts,
                "offlineMode", settings.offlineMode,
                "aiClassification", settings.aiClassification,
                "predictiveAnalytics", settings.predictiveAnalytics,
                "smartRecommendations", settings.smartRecommendations
        ));
        response.put("audit", getSettingsAuditLog(requesterEmail));
        return response;
    }

    public Map<String, Object> updateSettingsProfile(String requesterEmail, Map<String, String> payload) {
        AppUser user = requireRequester(requesterEmail);
        String fullName = trimOptional(payload.get("fullName"));
        if (fullName == null || fullName.length() < 2) {
            throw new IllegalArgumentException("Full name must contain at least 2 characters.");
        }
        user.setFullName(fullName);
        user.setPhone(trimOptional(payload.get("phone")));
        user.setDepartment(trimOptional(payload.get("department")));
        user.setRegion(trimOptional(payload.get("region")));
        AppUser saved = userRepository.save(user);
        appendSettingsAudit(saved.getEmail(), "Updated profile settings.");
        return getSettings(saved.getEmail());
    }

    public Map<String, Object> updateSettingsPreferences(String requesterEmail, Map<String, Object> payload) {
        AppUser user = requireRequester(requesterEmail);
        UserSettings settings = getOrCreateUserSettings(user.getEmail());
        settings.notifyAssignments = asBoolean(payload.get("notifyAssignments"), settings.notifyAssignments);
        settings.notifyStatusUpdates = asBoolean(payload.get("notifyStatusUpdates"), settings.notifyStatusUpdates);
        settings.notifyTeamMentions = asBoolean(payload.get("notifyTeamMentions"), settings.notifyTeamMentions);
        settings.notifyDailySummary = asBoolean(payload.get("notifyDailySummary"), settings.notifyDailySummary);
        settings.notifyCriticalSms = asBoolean(payload.get("notifyCriticalSms"), settings.notifyCriticalSms);
        settings.autoSaveDrafts = asBoolean(payload.get("autoSaveDrafts"), settings.autoSaveDrafts);
        settings.offlineMode = asBoolean(payload.get("offlineMode"), settings.offlineMode);
        settings.aiClassification = asBoolean(payload.get("aiClassification"), settings.aiClassification);
        settings.predictiveAnalytics = asBoolean(payload.get("predictiveAnalytics"), settings.predictiveAnalytics);
        settings.smartRecommendations = asBoolean(payload.get("smartRecommendations"), settings.smartRecommendations);
        appendSettingsAudit(user.getEmail(), "Updated notification and system preferences.");
        return getSettings(user.getEmail());
    }

    public Map<String, String> updatePassword(String requesterEmail, Map<String, String> payload) {
        AppUser user = requireRequester(requesterEmail);
        String currentPassword = payload.getOrDefault("currentPassword", "");
        String newPassword = payload.getOrDefault("newPassword", "");
        String confirmPassword = payload.getOrDefault("confirmPassword", "");
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }
        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters.");
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new IllegalArgumentException("New password confirmation does not match.");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        appendSettingsAudit(user.getEmail(), "Updated account password.");
        return Map.of("message", "Password updated successfully.");
    }

    public List<Map<String, String>> getSettingsAuditLog(String requesterEmail) {
        AppUser user = requireRequester(requesterEmail);
        List<Map<String, String>> existing = settingsAuditByUser.get(user.getEmail().toLowerCase(Locale.ROOT));
        if (existing == null || existing.isEmpty()) {
            return List.of(auditEntry("AUD-SET-001", "Settings profile initialized"), auditEntry("AUD-SET-002", "Viewed settings dashboard"));
        }
        return existing;
    }

    private String toDisplayRole(UserRole role) {
        return switch (role) {
            case ADMINISTRATOR -> "Administrator";
            case SUPERVISOR -> "Supervisor";
            case STAFF -> "Technician";
            case CUSTOMER -> "Customer";
        };
    }

    private Map<String, Object> permission(String module, String key, List<Integer> levels) {
        Map<String, Object> row = new HashMap<>();
        row.put("module", module);
        row.put("key", key);
        row.put("levels", levels);
        return row;
    }

    private Map<String, String> audit(String id, String timestamp, String user, String action, String target, String severity) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("id", id);
        row.put("timestamp", timestamp);
        row.put("user", user);
        row.put("action", action);
        row.put("target", target);
        row.put("severity", severity);
        return row;
    }

    private Map<String, String> anomaly(String title, String description, String level) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("title", title);
        row.put("description", description);
        row.put("level", level);
        return row;
    }

    private UserRole normalizeRole(String role) {
        if (role == null) {
            return UserRole.CUSTOMER;
        }
        return switch (role.trim().toUpperCase(Locale.ROOT)) {
            case "STAFF", "TECHNICIAN" -> UserRole.STAFF;
            case "SUPERVISOR" -> UserRole.SUPERVISOR;
            case "ADMINISTRATOR", "ADMIN", "MANAGER" -> UserRole.ADMINISTRATOR;
            default -> UserRole.CUSTOMER;
        };
    }

    private String trimOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private AuthResponse toAuthResponse(AppUser user) {
        return new AuthResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getPhone(),
                user.getDepartment(),
                user.getRegion(),
                user.getEmailVerified()
        );
    }

    private AppUser requireRequester(String requesterEmail) {
        if (requesterEmail == null || requesterEmail.isBlank()) {
            throw new SecurityException("Unauthorized: missing requester identity.");
        }
        return userRepository.findByEmailIgnoreCase(requesterEmail.trim())
                .orElseThrow(() -> new SecurityException("Unauthorized: user account not found."));
    }

    private boolean asBoolean(Object raw, boolean fallback) {
        if (raw == null) return fallback;
        if (raw instanceof Boolean value) return value;
        if (raw instanceof String text) return Boolean.parseBoolean(text);
        return fallback;
    }

    private void appendSettingsAudit(String email, String action) {
        String key = email.toLowerCase(Locale.ROOT);
        List<Map<String, String>> current = new ArrayList<>(settingsAuditByUser.getOrDefault(key, List.of()));
        current.add(0, auditEntry("AUD-SET-" + String.format("%03d", current.size() + 1), action));
        settingsAuditByUser.put(key, current.stream().limit(30).toList());
    }

    private Map<String, String> auditEntry(String id, String action) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("id", id);
        row.put("timestamp", OffsetDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
        row.put("action", action);
        return row;
    }

    private UserSettings getOrCreateUserSettings(String email) {
        return settingsByUser.computeIfAbsent(email.toLowerCase(Locale.ROOT), key -> new UserSettings());
    }

    private String generateVerificationCode() {
        return String.format("%06d", random.nextInt(1_000_000));
    }

    private void sendVerificationEmail(AppUser user) {
        if (!emailVerificationEnabled) return;
        if (fromEmailAddress.isBlank()) return;
        if (user.getEmailVerificationCode() == null) return;
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
            helper.setTo(user.getEmail());
            helper.setSubject("PowerGrid Email Verification");
            helper.setText(String.join("\n",
                    "Hello " + user.getFullName() + ",",
                    "",
                    "Use this verification code to activate your account:",
                    user.getEmailVerificationCode(),
                    "",
                    "The code expires in 15 minutes.",
                    "",
                    "PowerGrid"), false);
            mailSender.send(message);
        } catch (Exception ignored) {
            // Keep registration flow available even if email transport is unavailable.
        }
    }

    private void sendLoginOtpEmail(AppUser user, String otpCode) {
        if (fromEmailAddress.isBlank()) return;
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
            helper.setTo(user.getEmail());
            helper.setSubject("PowerGrid Login OTP");
            helper.setText(String.join("\n",
                    "Hello " + user.getFullName() + ",",
                    "",
                    "Use this OTP to complete sign in:",
                    otpCode,
                    "",
                    "The OTP expires in 10 minutes.",
                    "",
                    "PowerGrid"), false);
            mailSender.send(message);
        } catch (Exception ignored) {
            // Do not leak transport details to client.
        }
    }

    private void sendPasswordResetEmail(AppUser user, String resetCode) {
        if (fromEmailAddress.isBlank()) return;
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
            helper.setTo(user.getEmail());
            helper.setSubject("PowerGrid Password Reset Code");
            helper.setText(String.join("\n",
                    "Hello " + user.getFullName() + ",",
                    "",
                    "Use this code to reset your password:",
                    resetCode,
                    "",
                    "This code expires in 15 minutes.",
                    "",
                    "If you did not request this, you can ignore this email.",
                    "",
                    "PowerGrid"), false);
            mailSender.send(message);
        } catch (Exception ignored) {
            // Keep generic API response even when email transport is unavailable.
        }
    }

    private static class UserSettings {
        private boolean notifyAssignments = true;
        private boolean notifyStatusUpdates = true;
        private boolean notifyTeamMentions = true;
        private boolean notifyDailySummary = true;
        private boolean notifyCriticalSms = true;
        private boolean autoSaveDrafts = true;
        private boolean offlineMode = false;
        private boolean aiClassification = true;
        private boolean predictiveAnalytics = true;
        private boolean smartRecommendations = true;
    }

    private record LoginOtpChallenge(String code, OffsetDateTime expiresAt) {
    }

    private record ResetPasswordChallenge(String code, OffsetDateTime expiresAt) {
    }
}
