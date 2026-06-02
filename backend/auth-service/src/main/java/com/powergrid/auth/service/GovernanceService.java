package com.powergrid.auth.service;

import com.powergrid.auth.model.AppUser;
import com.powergrid.auth.model.PermissionGrant;
import com.powergrid.auth.model.SecurityAuditEvent;
import com.powergrid.auth.model.UserRole;
import com.powergrid.auth.repository.AppUserRepository;
import com.powergrid.auth.repository.PermissionGrantRepository;
import com.powergrid.auth.repository.SecurityAuditEventRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class GovernanceService {

    private static final Logger log = LoggerFactory.getLogger(GovernanceService.class);

    private static final List<String> ROLE_ORDER = List.of(
            "Administrator", "Supervisor", "Technician", "Customer"
    );

    private static final DateTimeFormatter AUDIT_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final PermissionGrantRepository permissionGrantRepository;
    private final SecurityAuditEventRepository securityAuditEventRepository;
    private final AppUserRepository userRepository;
    private final AtomicLong auditSequence = new AtomicLong(9000);

    public GovernanceService(
            PermissionGrantRepository permissionGrantRepository,
            SecurityAuditEventRepository securityAuditEventRepository,
            AppUserRepository userRepository
    ) {
        this.permissionGrantRepository = permissionGrantRepository;
        this.securityAuditEventRepository = securityAuditEventRepository;
        this.userRepository = userRepository;
    }

    @PostConstruct
    void seedDefaults() {
        syncAuditSequence();
        if (permissionGrantRepository.count() == 0) {
            seedDefaultPermissions();
        }
        enforceCustomerOnlyReportingPermission();
        if (securityAuditEventRepository.count() == 0) {
            recordEvent("System", null, "Governance module initialized", "Security & Audit", "normal");
        }
    }

    private void syncAuditSequence() {
        long maxExisting = securityAuditEventRepository.findMaxAuditNumber().orElse(9000L);
        auditSequence.set(Math.max(9000L, maxExisting));
    }

    public Map<String, Object> accessControlData(AppUser requester, List<Map<String, String>> users) {
        ensureAdministrator(requester);
        recordEvent(
                requester.getFullName(),
                requester.getEmail(),
                "Viewed access control matrix",
                "Access Control",
                "normal"
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("roles", ROLE_ORDER);
        response.put("permissions", buildPermissionMatrix());
        response.put("users", users);
        return response;
    }

    @Transactional
    public Map<String, Object> updatePermission(
            AppUser requester,
            String permissionKey,
            String roleName,
            boolean enabled
    ) {
        ensureAdministrator(requester);
        if (permissionKey == null || permissionKey.isBlank()) {
            throw new IllegalArgumentException("permissionKey is required.");
        }
        if (roleName == null || roleName.isBlank()) {
            throw new IllegalArgumentException("role is required.");
        }
        String normalizedRole = normalizeRoleName(roleName);
        if (!ROLE_ORDER.contains(normalizedRole)) {
            throw new IllegalArgumentException("Invalid role: " + roleName);
        }

        PermissionGrant grant = permissionGrantRepository
                .findByPermissionKeyAndRoleName(permissionKey.trim(), normalizedRole)
                .orElseThrow(() -> new IllegalArgumentException("Permission not found."));

        if ("Administrator".equals(normalizedRole)
                && "users.manage".equals(grant.getPermissionKey())
                && !enabled) {
            throw new IllegalArgumentException("User Administration cannot be disabled for Administrators.");
        }
        if ("incident.create_with_evidence".equals(grant.getPermissionKey())) {
            throw new IllegalArgumentException("Report Incident can only be managed for Customers.");
        }

        boolean previous = grant.isEnabled();
        if (previous == enabled) {
            Map<String, Object> unchanged = new LinkedHashMap<>();
            unchanged.put("message", "No change needed.");
            unchanged.put("permissions", buildPermissionMatrix());
            return unchanged;
        }

        grant.setEnabled(enabled);
        permissionGrantRepository.save(grant);

        String changeVerb = enabled ? "Granted" : "Revoked";
        recordEvent(
                requester.getFullName(),
                requester.getEmail(),
                changeVerb + " \"" + grant.getModule() + "\" for " + normalizedRole,
                "Access Control",
                enabled ? "normal" : "medium"
        );

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", changeVerb + " " + grant.getModule() + " for " + normalizedRole + ".");
        response.put("permissions", buildPermissionMatrix());
        return response;
    }

    public Map<String, Object> securityAuditData(AppUser requester) {
        ensureAdministrator(requester);
        recordEvent(
                requester.getFullName(),
                requester.getEmail(),
                "Viewed security audit dashboard",
                "Security & Audit",
                "normal"
        );

        List<Map<String, String>> logs = securityAuditEventRepository.findTop200ByOrderByOccurredAtDesc().stream()
                .map(this::mapAuditEvent)
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("logs", logs);
        response.put("anomalies", detectAnomalies());
        response.put("controls", List.of(
                Map.of("label", "Encryption Status", "value", "Enabled (AES-256 at rest)"),
                Map.of("label", "Retention Policy", "value", "Audit logs retained for 365 days"),
                Map.of("label", "MFA Coverage", "value", "Planned in next release")
        ));
        return response;
    }

    public void recordEvent(String actorName, String actorEmail, String action, String target, String severity) {
        try {
            SecurityAuditEvent event = new SecurityAuditEvent();
            event.setEventCode("AUD-" + auditSequence.incrementAndGet());
            event.setOccurredAt(OffsetDateTime.now(ZoneOffset.UTC));
            event.setActorName(actorName == null || actorName.isBlank() ? "System" : actorName.trim());
            event.setActorEmail(actorEmail == null ? "" : actorEmail.trim().toLowerCase(Locale.ROOT));
            event.setAction(action);
            event.setTarget(target);
            event.setSeverity(normalizeSeverity(severity));
            securityAuditEventRepository.save(event);
        } catch (RuntimeException exception) {
            syncAuditSequence();
            log.warn("Failed to record security audit event ({}): {}", action, exception.getMessage());
        }
    }

    public void recordFailedLogin(String email) {
        String actor = email == null || email.isBlank() ? "Unknown" : email.trim().toLowerCase(Locale.ROOT);
        recordEvent(actor, actor, "Failed login attempt", "Auth Gateway", "high");
    }

    public void recordSuccessfulLogin(AppUser user) {
        recordEvent(user.getFullName(), user.getEmail(), "Successful login", "Auth Gateway", "normal");
    }

    private List<Map<String, Object>> buildPermissionMatrix() {
        List<PermissionGrant> grants = permissionGrantRepository.findAllByOrderByModuleAscPermissionKeyAscRoleNameAsc();
        Map<String, Map<String, Object>> rows = new LinkedHashMap<>();
        for (PermissionGrant grant : grants) {
            Map<String, Object> row = rows.computeIfAbsent(grant.getPermissionKey(), key -> {
                Map<String, Object> created = new LinkedHashMap<>();
                created.put("module", grant.getModule());
                created.put("key", grant.getPermissionKey());
                created.put("levels", new int[ROLE_ORDER.size()]);
                return created;
            });
            int[] levels = (int[]) row.get("levels");
            int index = ROLE_ORDER.indexOf(grant.getRoleName());
            if (index >= 0) {
                levels[index] = grant.isEnabled() ? 1 : 0;
            }
        }
        return rows.values().stream()
                .sorted(Comparator.comparing(row -> String.valueOf(row.get("module"))))
                .toList();
    }

    private List<Map<String, String>> detectAnomalies() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        List<Map<String, String>> anomalies = new ArrayList<>();

        long failedLogins = securityAuditEventRepository.countByActionContainingIgnoreCaseAndOccurredAtAfter(
                "Failed login", now.minusMinutes(15)
        );
        if (failedLogins >= 3) {
            anomalies.add(anomaly(
                    "Suspicious login pattern",
                    failedLogins + " failed login attempt(s) in the last 15 minutes.",
                    "High"
            ));
        }

        long permissionChanges = securityAuditEventRepository.countByActionContainingIgnoreCaseAndOccurredAtAfter(
                "Granted", now.minusHours(1)
        ) + securityAuditEventRepository.countByActionContainingIgnoreCaseAndOccurredAtAfter(
                "Revoked", now.minusHours(1)
        );
        if (permissionChanges >= 3) {
            anomalies.add(anomaly(
                    "Unusual permission activity",
                    permissionChanges + " permission change(s) in the last hour.",
                    "Medium"
            ));
        }

        long highSeverity = securityAuditEventRepository.countBySeverityIgnoreCaseAndOccurredAtAfter(
                "high", now.minusHours(24)
        );
        if (highSeverity >= 5) {
            anomalies.add(anomaly(
                    "Elevated security risk",
                    highSeverity + " high-severity event(s) in the last 24 hours.",
                    "High"
            ));
        }

        if (anomalies.isEmpty()) {
            anomalies.add(anomaly(
                    "No active anomalies",
                    "No suspicious patterns detected in recent audit activity.",
                    "Low"
            ));
        }
        return anomalies;
    }

    private Map<String, String> mapAuditEvent(SecurityAuditEvent event) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("id", event.getEventCode());
        row.put("timestamp", event.getOccurredAt().format(AUDIT_TIME));
        row.put("user", event.getActorName());
        row.put("userEmail", event.getActorEmail() == null ? "" : event.getActorEmail());
        row.put("action", event.getAction());
        row.put("target", event.getTarget());
        row.put("severity", event.getSeverity());
        return row;
    }

    private void seedDefaultPermissions() {
        List<PermissionSeed> seeds = List.of(
                seed("Dashboard", "dashboard.view", List.of(1, 1, 1, 1)),
                seed("Report Incident + Attach Evidence", "incident.create_with_evidence", List.of(0, 0, 0, 1)),
                seed("Track Incident Status", "incident.track", List.of(1, 1, 1, 1)),
                seed("Receive Notifications", "incident.notifications", List.of(1, 1, 1, 1)),
                seed("Knowledge Base Access", "knowledge.read", List.of(1, 1, 1, 1)),
                seed("Assign Incident to Technician", "incident.assign", List.of(1, 1, 0, 0)),
                seed("View Assigned Incidents", "incident.assigned.view", List.of(1, 1, 1, 0)),
                seed("Update Incident Status", "incident.status.update", List.of(1, 1, 1, 0)),
                seed("Add Resolution Notes", "incident.resolution_notes.add", List.of(1, 1, 1, 0)),
                seed("Manage Technicians", "technician.manage", List.of(1, 1, 0, 0)),
                seed("Team / Technician Performance", "technician.performance.view", List.of(1, 1, 0, 0)),
                seed("SLA Compliance Monitoring", "sla.monitor", List.of(1, 1, 0, 0)),
                seed("Generate Operational Reports", "reports.operational.generate", List.of(1, 1, 0, 0)),
                seed("Manage Teams", "teams.manage", List.of(1, 0, 0, 0)),
                seed("Generate Overall Reports", "reports.overall.generate", List.of(1, 0, 0, 0)),
                seed("User Administration", "users.manage", List.of(1, 0, 0, 0)),
                seed("Role & Permission Assignment", "roles.permissions.assign", List.of(1, 0, 0, 0)),
                seed("Security & Audit Analytics", "audit.view", List.of(1, 0, 0, 0))
        );

        for (PermissionSeed seed : seeds) {
            for (int i = 0; i < ROLE_ORDER.size(); i++) {
                PermissionGrant grant = new PermissionGrant();
                grant.setPermissionKey(seed.key());
                grant.setModule(seed.module());
                grant.setRoleName(ROLE_ORDER.get(i));
                grant.setEnabled(seed.levels().get(i) == 1);
                permissionGrantRepository.save(grant);
            }
        }
    }

    private void enforceCustomerOnlyReportingPermission() {
        List<PermissionGrant> reportingGrants = permissionGrantRepository
                .findAllByOrderByModuleAscPermissionKeyAscRoleNameAsc()
                .stream()
                .filter(grant -> "incident.create_with_evidence".equals(grant.getPermissionKey()))
                .toList();
        for (PermissionGrant grant : reportingGrants) {
            boolean shouldEnable = "Customer".equals(grant.getRoleName());
            if (grant.isEnabled() != shouldEnable) {
                grant.setEnabled(shouldEnable);
                permissionGrantRepository.save(grant);
            }
        }
    }

    private PermissionSeed seed(String module, String key, List<Integer> levels) {
        return new PermissionSeed(module, key, levels);
    }

    private record PermissionSeed(String module, String key, List<Integer> levels) {
    }

    private Map<String, String> anomaly(String title, String description, String level) {
        Map<String, String> row = new LinkedHashMap<>();
        row.put("title", title);
        row.put("description", description);
        row.put("level", level);
        return row;
    }

    private String normalizeRoleName(String roleName) {
        return switch (roleName.trim().toLowerCase(Locale.ROOT)) {
            case "administrator", "admin" -> "Administrator";
            case "supervisor" -> "Supervisor";
            case "technician", "staff" -> "Technician";
            case "customer" -> "Customer";
            default -> roleName.trim();
        };
    }

    private String normalizeSeverity(String severity) {
        if (severity == null) return "normal";
        return switch (severity.trim().toLowerCase(Locale.ROOT)) {
            case "high" -> "high";
            case "medium" -> "medium";
            case "low" -> "normal";
            default -> "normal";
        };
    }

    private void ensureAdministrator(AppUser requester) {
        if (requester.getRole() != UserRole.ADMINISTRATOR) {
            throw new SecurityException("Only administrators can manage access control and security audit.");
        }
    }

    public Optional<AppUser> findRequester(String email) {
        if (email == null || email.isBlank()) {
            return Optional.empty();
        }
        return userRepository.findByEmailIgnoreCase(email.trim());
    }

    public List<String> getEffectivePermissionKeys(UserRole role) {
        return permissionGrantRepository.findAllByOrderByModuleAscPermissionKeyAscRoleNameAsc().stream()
                .filter(grant -> grant.getRoleName().equals(roleDisplayName(role)))
                .filter(PermissionGrant::isEnabled)
                .map(PermissionGrant::getPermissionKey)
                .distinct()
                .sorted()
                .toList();
    }

    public boolean isPermissionEnabled(String permissionKey, UserRole role) {
        return permissionGrantRepository.findByPermissionKeyAndRoleName(permissionKey, roleDisplayName(role))
                .map(PermissionGrant::isEnabled)
                .orElse(false);
    }

    private String roleDisplayName(UserRole role) {
        return switch (role) {
            case ADMINISTRATOR -> "Administrator";
            case SUPERVISOR -> "Supervisor";
            case STAFF -> "Technician";
            case CUSTOMER -> "Customer";
        };
    }
}
