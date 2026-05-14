package com.powergrid.auth.service;

import com.powergrid.auth.dto.AuthResponse;
import com.powergrid.auth.dto.LoginRequest;
import com.powergrid.auth.dto.RegisterRequest;
import com.powergrid.auth.model.AppUser;
import com.powergrid.auth.model.UserRole;
import com.powergrid.auth.repository.AppUserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AuthService {

    private final AppUserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthService(AppUserRepository userRepository) {
        this.userRepository = userRepository;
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

        AppUser savedUser = userRepository.save(user);
        return new AuthResponse(savedUser.getId(), savedUser.getFullName(), savedUser.getEmail(), savedUser.getRole());
    }

    public AuthResponse login(LoginRequest request) {
        AppUser user = userRepository.findByEmailIgnoreCase(request.getEmail().trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password."));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password.");
        }

        return new AuthResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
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
        List<String> roles = List.of("Administrator", "Supervisor", "Operational Staff", "Customer");
        List<Map<String, Object>> permissions = List.of(
                permission("Dashboard", "dashboard.view", List.of(1, 1, 1, 1)),
                permission("Incident Reporting", "incident.create", List.of(1, 1, 1, 1)),
                permission("Incident Monitoring", "incident.manage", List.of(1, 1, 1, 0)),
                permission("Resource Dispatch", "resource.assign", List.of(1, 1, 1, 0)),
                permission("Reporting & Analytics", "analytics.export", List.of(1, 1, 0, 0)),
                permission("User Administration", "users.manage", List.of(1, 0, 0, 0)),
                permission("Security & Audit", "audit.view", List.of(1, 0, 0, 0))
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

    private String toDisplayRole(UserRole role) {
        return switch (role) {
            case ADMINISTRATOR -> "Administrator";
            case SUPERVISOR -> "Supervisor";
            case STAFF -> "Operational Staff";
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
            case "STAFF" -> UserRole.STAFF;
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
}
