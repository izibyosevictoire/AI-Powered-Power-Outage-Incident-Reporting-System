package com.powergrid.auth.service;

import com.powergrid.auth.dto.AdminCreateUserRequest;
import com.powergrid.auth.dto.AdminUpdateUserRequest;
import com.powergrid.auth.dto.AuthResponse;
import com.powergrid.auth.dto.LoginRequest;
import com.powergrid.auth.dto.RegisterRequest;
import com.powergrid.auth.model.AppUser;
import com.powergrid.auth.model.UserRole;
import com.powergrid.auth.repository.AppUserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import java.security.SecureRandom;
import java.util.Random;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final AppUserRepository userRepository;
    private final GovernanceService governanceService;
    private final JavaMailSender mailSender;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Map<String, ResetPasswordChallenge> resetPasswordByEmail = new ConcurrentHashMap<>();
    private final boolean emailVerificationEnabled;
    private final boolean devLogOnlyEmail;
    private final String mailPassword;
    private final String fromEmailAddress;
    private final String fromDisplayName;
    private final Random random = new Random();
    private final SecureRandom secureRandom = new SecureRandom();
    private static final String TEMP_PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

    public AuthService(
            AppUserRepository userRepository,
            GovernanceService governanceService,
            JavaMailSender mailSender,
            @Value("${app.auth.email-verification.enabled:true}") boolean emailVerificationEnabled,
            @Value("${app.auth.email.dev-log-only:false}") boolean devLogOnlyEmail,
            @Value("${spring.mail.password:}") String mailPassword,
            @Value("${app.auth.email-verification.from:}") String fromEmailAddress,
            @Value("${app.auth.email-verification.from-name:PowerGrid}") String fromDisplayName
    ) {
        this.userRepository = userRepository;
        this.governanceService = governanceService;
        this.mailSender = mailSender;
        this.emailVerificationEnabled = emailVerificationEnabled;
        this.devLogOnlyEmail = devLogOnlyEmail;
        this.mailPassword = mailPassword == null ? "" : mailPassword.trim();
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
        user.setRole(UserRole.CUSTOMER);
        user.setPhone(trimOptional(request.getPhone()));
        user.setDepartment(trimOptional(request.getDepartment()));
        user.setRegion(trimOptional(request.getRegion()));
        if (emailVerificationEnabled) {
            user.setEmailVerified(false);
            user.setEmailVerificationCode(generateVerificationCode());
            user.setEmailVerificationExpiresAt(OffsetDateTime.now().plusMinutes(15));
            user.setEmailVerificationResent(false);
        } else {
            user.setEmailVerified(true);
            user.setEmailVerificationCode(null);
            user.setEmailVerificationExpiresAt(null);
        }
        user.setMustChangePassword(false);

        AppUser savedUser = userRepository.save(user);
        if (emailVerificationEnabled) {
            sendVerificationEmail(savedUser);
        }
        return toAuthResponse(savedUser);
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        Optional<AppUser> found = userRepository.findByEmailIgnoreCase(email);
        if (found.isEmpty()) {
            governanceService.recordFailedLogin(email);
            throw new IllegalArgumentException("Invalid email or password.");
        }
        AppUser user = found.get();
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            governanceService.recordFailedLogin(email);
            throw new IllegalArgumentException("Invalid email or password.");
        }
        if (emailVerificationEnabled
                && Boolean.FALSE.equals(user.getEmailVerified())
                && !Boolean.TRUE.equals(user.getMustChangePassword())) {
            throw new IllegalArgumentException("Please verify your email before logging in.");
        }
        governanceService.recordSuccessfulLogin(user);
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
        appendSettingsAudit(user, "Reset password via forgot-password flow.");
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
        if (Boolean.TRUE.equals(user.getEmailVerificationResent())) {
            throw new IllegalArgumentException("Verification code was already resent once. Check your inbox or register again.");
        }
        user.setEmailVerificationCode(generateVerificationCode());
        user.setEmailVerificationExpiresAt(OffsetDateTime.now().plusMinutes(15));
        user.setEmailVerificationResent(true);
        AppUser saved = userRepository.save(user);
        sendVerificationEmail(saved);
        return Map.of("message", "Verification code resent once.");
    }

    public Map<String, String> createUserByAdmin(String requesterEmail, AdminCreateUserRequest request) {
        AppUser admin = requireAdministrator(requesterEmail);
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("Email is already registered.");
        }

        String temporaryPassword = generateTemporaryPassword();

        AppUser user = new AppUser();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(temporaryPassword));
        user.setRole(normalizeAdminAssignableRole(request.getRole()));
        user.setPhone(request.getPhone().trim());
        user.setDepartment(trimOptional(request.getDepartment()));
        user.setRegion(trimOptional(request.getRegion()));
        user.setAddress(trimOptional(request.getAddress()));
        if (user.getRole() == UserRole.STAFF) {
            requireTechnicianLocation(user.getRegion());
        }
        user.setEmailVerified(false);
        user.setEmailVerificationCode(null);
        user.setEmailVerificationExpiresAt(null);
        user.setEmailVerificationResent(false);
        user.setMustChangePassword(true);

        AppUser savedUser = userRepository.save(user);
        try {
            sendWelcomeCredentialsEmail(savedUser, temporaryPassword);
        } catch (RuntimeException mailError) {
            userRepository.delete(savedUser);
            throw mailError;
        }
        appendSettingsAudit(admin, "Created user account for " + savedUser.getEmail() + " (" + toDisplayRole(savedUser.getRole()) + ").");
        governanceService.recordEvent(
                admin.getFullName(),
                admin.getEmail(),
                "Created user " + savedUser.getEmail() + " (" + toDisplayRole(savedUser.getRole()) + ")",
                "User Management",
                "medium"
        );

        Map<String, String> response = new LinkedHashMap<>();
        String inviteMessage = devLogOnlyEmail
                ? "User invited. DEV mode: temporary password was written to the auth-service terminal (not emailed). Share it with the user securely."
                : "Invite sent. A temporary password was emailed to " + savedUser.getEmail() + ".";
        response.put("message", inviteMessage);
        response.put("email", savedUser.getEmail());
        response.put("role", toDisplayRole(savedUser.getRole()));
        return response;
    }

    public Map<String, String> completeFirstLoginPassword(Map<String, String> payload) {
        String email = payload.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
        String currentPassword = payload.getOrDefault("currentPassword", "");
        String newPassword = payload.getOrDefault("newPassword", "");
        String confirmPassword = payload.getOrDefault("confirmPassword", "");
        if (email.isBlank() || currentPassword.isBlank() || newPassword.isBlank() || confirmPassword.isBlank()) {
            throw new IllegalArgumentException("Email, current password, and new password fields are required.");
        }
        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters.");
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new IllegalArgumentException("New password confirmation does not match.");
        }

        AppUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("Account not found."));
        if (!Boolean.TRUE.equals(user.getMustChangePassword())) {
            throw new IllegalArgumentException("A password change is not required for this account.");
        }
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setMustChangePassword(false);
        appendSettingsAudit(user, "Completed first-login password change.");

        Map<String, String> response = new LinkedHashMap<>();
        response.put("email", user.getEmail());

        if (emailVerificationEnabled) {
            issueEmailVerificationCode(user);
            userRepository.save(user);
            sendVerificationEmailRequired(user);
            response.put("verificationRequired", "true");
            response.put("message", "Password updated. Enter the 6-digit code sent to your email.");
            return response;
        }

        user.setEmailVerified(true);
        user.setEmailVerificationCode(null);
        user.setEmailVerificationExpiresAt(null);
        userRepository.save(user);
        response.put("verificationRequired", "false");
        response.put("message", "Password updated successfully.");
        return response;
    }

    public List<Map<String, String>> listUsers(String requesterEmail) {
        requireAdministrator(requesterEmail);
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(AppUser::getCreatedAt).reversed())
                .map(this::toUserRow)
                .toList();
    }

    public List<Map<String, String>> listMessagingContacts(String requesterEmail, String requesterRoleHeader) {
        if (requesterEmail == null || requesterEmail.isBlank()) {
            throw new SecurityException("Authentication required.");
        }
        UserRole requesterRole = resolveRequesterRole(requesterRoleHeader);
        String self = requesterEmail.trim().toLowerCase(Locale.ROOT);
        return userRepository.findAll().stream()
                .filter(user -> !user.getEmail().equalsIgnoreCase(self))
                .filter(user -> canMessage(requesterRole, user.getRole()))
                .sorted(Comparator.comparing(AppUser::getFullName, String.CASE_INSENSITIVE_ORDER))
                .map(this::toUserRow)
                .toList();
    }

    public List<Map<String, String>> listFieldStaff(String requesterEmail, String requesterRoleHeader) {
        ensureSupervisorOrAdministrator(requesterEmail, requesterRoleHeader);
        return userRepository.findAll().stream()
                .filter(user -> user.getRole() == UserRole.STAFF)
                .sorted(Comparator.comparing(AppUser::getFullName, String.CASE_INSENSITIVE_ORDER))
                .map(this::toUserRow)
                .toList();
    }

    private void ensureSupervisorOrAdministrator(String requesterEmail, String requesterRoleHeader) {
        UserRole resolved = resolveRequesterRole(requesterRoleHeader);
        if (resolved == UserRole.SUPERVISOR || resolved == UserRole.ADMINISTRATOR) {
            return;
        }
        AppUser requester = requireRequester(requesterEmail);
        if (requester.getRole() != UserRole.SUPERVISOR && requester.getRole() != UserRole.ADMINISTRATOR) {
            throw new SecurityException("Forbidden: field staff directory is restricted to supervisors and administrators.");
        }
    }

    private UserRole resolveRequesterRole(String roleHeader) {
        if (roleHeader == null || roleHeader.isBlank()) {
            return UserRole.CUSTOMER;
        }
        return switch (roleHeader.trim().toLowerCase(Locale.ROOT)) {
            case "technician", "staff" -> UserRole.STAFF;
            case "supervisor" -> UserRole.SUPERVISOR;
            case "administrator" -> UserRole.ADMINISTRATOR;
            default -> UserRole.CUSTOMER;
        };
    }

    private boolean canMessage(UserRole from, UserRole to) {
        if (from == UserRole.CUSTOMER) {
            return to == UserRole.STAFF || to == UserRole.SUPERVISOR || to == UserRole.ADMINISTRATOR;
        }
        return true;
    }

    public Map<String, String> updateUserByAdmin(String requesterEmail, UUID userId, AdminUpdateUserRequest request) {
        AppUser admin = requireAdministrator(requesterEmail);
        AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (!user.getEmail().equalsIgnoreCase(normalizedEmail)
                && userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new IllegalArgumentException("Email is already registered.");
        }

        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(request.getPhone().trim());
        user.setDepartment(trimOptional(request.getDepartment()));
        user.setRegion(trimOptional(request.getRegion()));
        user.setAddress(trimOptional(request.getAddress()));

        if (user.getRole() == UserRole.ADMINISTRATOR) {
            if (!toDisplayRole(UserRole.ADMINISTRATOR).equalsIgnoreCase(request.getRole().trim())) {
                throw new IllegalArgumentException("Administrator role cannot be changed here.");
            }
        } else {
            user.setRole(normalizeAdminAssignableRole(request.getRole()));
        }
        if (user.getRole() == UserRole.STAFF) {
            requireTechnicianLocation(user.getRegion());
        }

        AppUser saved = userRepository.save(user);
        appendSettingsAudit(admin, "Updated user " + saved.getEmail() + ".");
        governanceService.recordEvent(
                admin.getFullName(),
                admin.getEmail(),
                "Updated user " + saved.getEmail(),
                "User Management",
                "normal"
        );
        return toUserRow(saved);
    }

    public Map<String, String> deleteUserByAdmin(String requesterEmail, UUID userId) {
        AppUser admin = requireAdministrator(requesterEmail);
        AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found."));

        if (admin.getId().equals(user.getId())) {
            throw new IllegalArgumentException("You cannot delete your own account.");
        }
        if (user.getRole() == UserRole.ADMINISTRATOR) {
            throw new IllegalArgumentException("Administrator accounts cannot be deleted from the app.");
        }

        userRepository.delete(user);
        appendSettingsAudit(admin, "Deleted user account " + user.getEmail() + ".");
        governanceService.recordEvent(
                admin.getFullName(),
                admin.getEmail(),
                "Deleted user " + user.getEmail(),
                "User Management",
                "high"
        );
        return Map.of("message", "User deleted successfully.");
    }

    private Map<String, String> toUserRow(AppUser user) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("id", user.getId().toString());
        row.put("name", user.getFullName());
        row.put("email", user.getEmail());
        row.put("phone", user.getPhone() == null ? "" : user.getPhone());
        row.put("role", toDisplayRole(user.getRole()));
        row.put("status", "Active");
        row.put("department", user.getDepartment() == null ? "N/A" : user.getDepartment());
        row.put("region", user.getRegion() == null ? "N/A" : user.getRegion());
        row.put("address", user.getAddress() == null ? "" : user.getAddress());
        return row;
    }

    public Map<String, Object> accessControlData(String requesterEmail) {
        AppUser requester = requireAdministrator(requesterEmail);
        return governanceService.accessControlData(requester, listUsersForInternalUse());
    }

    public Map<String, Object> updateAccessControlPermission(String requesterEmail, Map<String, Object> payload) {
        AppUser requester = requireAdministrator(requesterEmail);
        String permissionKey = payload.get("permissionKey") == null ? "" : String.valueOf(payload.get("permissionKey"));
        String role = payload.get("role") == null ? "" : String.valueOf(payload.get("role"));
        boolean enabled = asBoolean(payload.get("enabled"), false);
        return governanceService.updatePermission(requester, permissionKey, role, enabled);
    }

    public Map<String, Object> securityAuditData(String requesterEmail) {
        AppUser requester = requireAdministrator(requesterEmail);
        return governanceService.securityAuditData(requester);
    }

    public Map<String, Object> getSettings(String requesterEmail) {
        AppUser user = requireRequester(requesterEmail);
        UserSettings settings = loadUserSettings(user);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("role", user.getRole().name().toLowerCase(Locale.ROOT));
        Map<String, String> profile = new LinkedHashMap<>();
        profile.put("userId", user.getId().toString());
        profile.put("fullName", user.getFullName());
        profile.put("email", user.getEmail());
        profile.put("phone", user.getPhone() == null ? "" : user.getPhone());
        profile.put("department", user.getDepartment() == null ? "" : user.getDepartment());
        profile.put("region", user.getRegion() == null ? "" : user.getRegion());
        profile.put("address", user.getAddress() == null ? "" : user.getAddress());
        response.put("profile", profile);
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
        response.put("audit", readSettingsAudit(user));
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
        user.setAddress(trimOptional(payload.get("address")));
        if (user.getRole() == UserRole.STAFF) {
            requireTechnicianLocation(user.getRegion());
        }
        AppUser saved = userRepository.save(user);
        appendSettingsAudit(saved, "Updated profile settings.");
        return getSettings(saved.getEmail());
    }

    public Map<String, Object> updateSettingsPreferences(String requesterEmail, Map<String, Object> payload) {
        AppUser user = requireRequester(requesterEmail);
        UserSettings settings = loadUserSettings(user);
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
        persistUserSettings(user, settings);
        appendSettingsAudit(user, "Updated notification and system preferences.");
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
        appendSettingsAudit(user, "Updated account password.");
        return Map.of("message", "Password updated successfully.");
    }

    public List<Map<String, String>> getSettingsAuditLog(String requesterEmail) {
        AppUser user = requireRequester(requesterEmail);
        return readSettingsAudit(user);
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

    private List<Map<String, String>> listUsersForInternalUse() {
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(AppUser::getCreatedAt).reversed())
                .map(this::toUserRow)
                .toList();
    }

    private UserRole normalizeAdminAssignableRole(String role) {
        if (role == null || role.isBlank()) {
            throw new IllegalArgumentException("Role is required.");
        }
        return switch (role.trim().toUpperCase(Locale.ROOT)) {
            case "STAFF", "TECHNICIAN" -> UserRole.STAFF;
            case "SUPERVISOR" -> UserRole.SUPERVISOR;
            case "CUSTOMER" -> UserRole.CUSTOMER;
            default -> throw new IllegalArgumentException(
                    "Invalid role. Allowed roles: Customer, Technician, Supervisor.");
        };
    }

    private AppUser requireAdministrator(String requesterEmail) {
        AppUser requester = requireRequester(requesterEmail);
        if (requester.getRole() != UserRole.ADMINISTRATOR) {
            throw new SecurityException("Only administrators can manage users.");
        }
        return requester;
    }

    private String trimOptional(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private void requireTechnicianLocation(String workAddress) {
        if (workAddress == null || workAddress.isBlank()) {
            throw new IllegalArgumentException("Work address is required for technicians.");
        }
    }

    public Map<String, Object> getMyPermissions(String requesterEmail) {
        AppUser user = requireRequester(requesterEmail);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("role", toDisplayRole(user.getRole()));
        response.put("permissions", governanceService.getEffectivePermissionKeys(user.getRole()));
        return response;
    }

    public boolean hasPermission(String email, String permissionKey) {
        if (email == null || email.isBlank() || permissionKey == null || permissionKey.isBlank()) {
            return false;
        }
        return userRepository.findByEmailIgnoreCase(email.trim())
                .map(user -> governanceService.isPermissionEnabled(permissionKey.trim(), user.getRole()))
                .orElse(false);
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
                user.getEmailVerified(),
                Boolean.TRUE.equals(user.getMustChangePassword()),
                governanceService.getEffectivePermissionKeys(user.getRole())
        );
    }

    private String generateTemporaryPassword() {
        StringBuilder builder = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            builder.append(TEMP_PASSWORD_ALPHABET.charAt(secureRandom.nextInt(TEMP_PASSWORD_ALPHABET.length())));
        }
        return builder.toString();
    }

    private void sendWelcomeCredentialsEmail(AppUser user, String temporaryPassword) {
        sendTransactionalEmail(
                user.getEmail(),
                "Welcome to PowerGrid",
                String.join("\n",
                        "Hello " + user.getFullName() + ",",
                        "",
                        "Welcome to PowerGrid! Your account is ready.",
                        "",
                        "Sign in with:",
                        "  Email: " + user.getEmail(),
                        "  Temporary password: " + temporaryPassword,
                        "",
                        "On your first sign-in, choose a new password and verify your email with the code we send you.",
                        "",
                        "PowerGrid")
        );
    }

    private void issueEmailVerificationCode(AppUser user) {
        user.setEmailVerified(false);
        user.setEmailVerificationCode(generateVerificationCode());
        user.setEmailVerificationExpiresAt(OffsetDateTime.now().plusMinutes(15));
        user.setEmailVerificationResent(false);
    }

    private void sendVerificationEmailRequired(AppUser user) {
        if (!emailVerificationEnabled) {
            return;
        }
        if (user.getEmailVerificationCode() == null) {
            throw new IllegalStateException("Verification code is missing.");
        }
        sendTransactionalEmail(
                user.getEmail(),
                "PowerGrid Email Verification",
                String.join("\n",
                        "Hello " + user.getFullName() + ",",
                        "",
                        "Use this verification code to activate your account:",
                        user.getEmailVerificationCode(),
                        "",
                        "The code expires in 15 minutes.",
                        "",
                        "PowerGrid")
        );
    }

    private void sendTransactionalEmail(String to, String subject, String body) {
        if (fromEmailAddress.isBlank()) {
            throw new IllegalArgumentException(
                    "Email is not configured. Copy auth-service application-local.yml.example to application-local.yml, then set spring.mail.username and spring.mail.password (Google App Password).");
        }
        if (devLogOnlyEmail) {
            log.warn(
                    "DEV email (not sent via SMTP) — to: {}, subject: {}\n{}",
                    to,
                    subject,
                    body
            );
            return;
        }
        if (mailPassword.isBlank()) {
            throw new IllegalArgumentException(
                    "SMTP password is missing. Run backend/scripts/setup-smtp.ps1 or set spring.mail.password in auth-service application-local.yml (use a Google App Password, not your normal Gmail password).");
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(body, false);
            mailSender.send(message);
        } catch (Exception exception) {
            throw new IllegalArgumentException(
                    "Unable to send email. Use a Google App Password in application-local.yml, enable 2FA on Gmail, then restart auth-service.",
                    exception
            );
        }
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

    private void appendSettingsAudit(AppUser user, String action) {
        List<Map<String, String>> current = new ArrayList<>(readSettingsAudit(user));
        current.add(0, auditEntry("AUD-SET-" + String.format("%03d", current.size() + 1), action));
        List<Map<String, String>> trimmed = current.stream().limit(30).toList();
        try {
            user.setSettingsAuditJson(objectMapper.writeValueAsString(trimmed));
            userRepository.save(user);
        } catch (Exception exception) {
            throw new IllegalArgumentException("Unable to save settings audit log.");
        }
    }

    private List<Map<String, String>> readSettingsAudit(AppUser user) {
        String raw = user.getSettingsAuditJson();
        if (raw == null || raw.isBlank()) {
            return new ArrayList<>(List.of(
                    auditEntry("AUD-SET-001", "Settings profile initialized"),
                    auditEntry("AUD-SET-002", "Viewed settings dashboard")
            ));
        }
        try {
            List<Map<String, String>> parsed = objectMapper.readValue(raw, new TypeReference<>() {});
            return parsed == null ? new ArrayList<>() : new ArrayList<>(parsed);
        } catch (Exception exception) {
            return new ArrayList<>(List.of(auditEntry("AUD-SET-001", "Settings profile initialized")));
        }
    }

    private UserSettings loadUserSettings(AppUser user) {
        String raw = user.getSettingsJson();
        if (raw == null || raw.isBlank()) {
            return new UserSettings();
        }
        try {
            UserSettings parsed = objectMapper.readValue(raw, UserSettings.class);
            return parsed == null ? new UserSettings() : parsed;
        } catch (Exception exception) {
            return new UserSettings();
        }
    }

    private void persistUserSettings(AppUser user, UserSettings settings) {
        try {
            user.setSettingsJson(objectMapper.writeValueAsString(settings));
            userRepository.save(user);
        } catch (Exception exception) {
            throw new IllegalArgumentException("Unable to save preferences.");
        }
    }

    private Map<String, String> auditEntry(String id, String action) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("id", id);
        row.put("timestamp", OffsetDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
        row.put("action", action);
        return row;
    }

    private String generateVerificationCode() {
        return String.format("%06d", random.nextInt(1_000_000));
    }

    private void sendVerificationEmail(AppUser user) {
        if (!emailVerificationEnabled) return;
        if (user.getEmailVerificationCode() == null) return;
        try {
            sendVerificationEmailRequired(user);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Account created but verification email could not be sent. " + exception.getMessage());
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

    public static class UserSettings {
        public boolean notifyAssignments = true;
        public boolean notifyStatusUpdates = true;
        public boolean notifyTeamMentions = true;
        public boolean notifyDailySummary = true;
        public boolean notifyCriticalSms = false;
        public boolean autoSaveDrafts = true;
        public boolean offlineMode = false;
        public boolean aiClassification = true;
        public boolean predictiveAnalytics = true;
        public boolean smartRecommendations = true;
    }

    private record ResetPasswordChallenge(String code, OffsetDateTime expiresAt) {
    }
}
