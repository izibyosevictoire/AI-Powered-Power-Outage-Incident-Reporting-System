package com.powergrid.incident.controller;

import com.powergrid.incident.service.ChatService;
import com.powergrid.incident.service.OperationsService;
import com.powergrid.incident.service.ResourceDispatchService;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/operations")
public class OperationsController {

    private final OperationsService operationsService;
    private final ChatService chatService;
    private final ResourceDispatchService resourceDispatchService;

    public OperationsController(
            OperationsService operationsService,
            ChatService chatService,
            ResourceDispatchService resourceDispatchService
    ) {
        this.operationsService = operationsService;
        this.chatService = chatService;
        this.resourceDispatchService = resourceDispatchService;
    }

    @GetMapping("/communications")
    public Map<String, Object> communications() {
        return operationsService.getCommunicationsData();
    }

    @PostMapping("/communications/send")
    public Map<String, Object> sendMessage(@RequestBody Map<String, String> payload) {
        return operationsService.sendMessage(payload);
    }

    @GetMapping("/chat/inbox")
    public Map<String, Object> chatInbox(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole,
            @RequestHeader(value = "X-User-Name", required = false) String requesterName
    ) {
        return chatService.getInbox(requesterEmail, requesterRole, requesterName);
    }

    @GetMapping("/chat/thread")
    public Map<String, Object> chatThread(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole,
            @RequestParam("with") String withEmail
    ) {
        return chatService.getThread(requesterEmail, requesterRole, withEmail);
    }

    @PostMapping("/chat/send")
    public Map<String, Object> chatSend(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole,
            @RequestHeader(value = "X-User-Name", required = false) String requesterName,
            @RequestBody Map<String, String> payload
    ) {
        return chatService.sendMessage(requesterEmail, requesterRole, requesterName, payload);
    }

    @PostMapping("/chat/read")
    public Map<String, String> chatMarkRead(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole,
            @RequestBody Map<String, String> payload
    ) {
        return chatService.markThreadRead(requesterEmail, requesterRole, payload.get("withEmail"));
    }

    @GetMapping("/map/outages")
    public List<Map<String, Object>> outages() {
        return operationsService.getOutageMapData();
    }

    @GetMapping("/analytics")
    public Map<String, Object> analytics(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        operationsService.requirePermission(
                requesterEmail,
                "reports.operational.generate",
                "Forbidden: you need Generate Operational Reports permission to view analytics."
        );
        return operationsService.getAnalyticsData();
    }

    @GetMapping("/reports/overall")
    public Map<String, Object> overallReports(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole,
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "endDate", required = false) String endDate
    ) {
        operationsService.requirePermission(
                requesterEmail,
                "reports.overall.generate",
                "Forbidden: you need Generate Overall Reports permission to view this report."
        );
        return operationsService.getOverallReportsData(startDate, endDate, requesterEmail, requesterRole);
    }

    @GetMapping("/knowledge-base")
    public Map<String, Object> knowledgeBase() {
        return operationsService.getKnowledgeBaseData();
    }

    @GetMapping("/knowledge-base/articles/{articleId}")
    public Map<String, Object> knowledgeBaseArticle(@PathVariable String articleId) {
        return operationsService.getKnowledgeBaseArticle(articleId);
    }

    @GetMapping("/resources")
    public Map<String, Object> resources(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return resourceDispatchService.getResources(requesterEmail, requesterRole);
    }

    @GetMapping("/resources/notifications")
    public List<Map<String, String>> assignmentNotifications(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail
    ) {
        return resourceDispatchService.getAssignmentNotifications(requesterEmail);
    }

    @GetMapping("/resources/my-teams")
    public List<String> myTeams(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return resourceDispatchService.getMyTeamNames(requesterEmail, requesterRole);
    }

    @GetMapping("/resources/recommend")
    public Map<String, Object> recommendTeam(
            @RequestParam("incidentId") String incidentId,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return resourceDispatchService.recommendTeam(incidentId, requesterEmail, requesterRole);
    }

    @PostMapping("/resources/teams")
    public Map<String, Object> createTeam(
            @RequestBody Map<String, Object> payload,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return resourceDispatchService.createTeam(payload, requesterEmail, requesterRole);
    }

    @PutMapping("/resources/teams/{teamId}")
    public Map<String, Object> updateTeam(
            @PathVariable UUID teamId,
            @RequestBody Map<String, Object> payload,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return resourceDispatchService.updateTeam(teamId, payload, requesterEmail, requesterRole);
    }

    @DeleteMapping("/resources/teams/{teamId}")
    public Map<String, String> deleteTeam(
            @PathVariable UUID teamId,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        return resourceDispatchService.deleteTeam(teamId, requesterEmail, requesterRole);
    }

    @PostMapping("/resources/dispatch")
    public Map<String, Object> dispatchTeam(
            @RequestBody Map<String, String> payload,
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        String incidentId = payload.getOrDefault("incidentId", "");
        String teamIdRaw = payload.getOrDefault("teamId", "");
        if (teamIdRaw.isBlank()) {
            throw new IllegalArgumentException("teamId is required.");
        }
        UUID teamId;
        try {
            teamId = UUID.fromString(teamIdRaw);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Invalid teamId.");
        }
        return resourceDispatchService.dispatchTeam(incidentId, teamId, requesterEmail, requesterRole);
    }

    @GetMapping("/ai/classification")
    public Map<String, Object> aiClassification() {
        return operationsService.getAiClassificationData();
    }

    @PostMapping("/ai/classification/override")
    public Map<String, Object> saveClassificationOverride(@RequestBody Map<String, String> payload) {
        return operationsService.saveClassificationOverride(payload);
    }

    @GetMapping("/predictive")
    public Map<String, Object> predictive(
            @RequestHeader(value = "X-User-Email", required = false) String requesterEmail,
            @RequestHeader(value = "X-User-Role", required = false) String requesterRole
    ) {
        operationsService.requirePermission(
                requesterEmail,
                "reports.operational.generate",
                "Forbidden: you need Generate Operational Reports permission to view predictive analytics."
        );
        return operationsService.getPredictiveAnalyticsData();
    }

    @GetMapping("/ai/assistant-summary")
    public Map<String, Object> assistantSummary() {
        return operationsService.getAiAssistantSummary();
    }

    @GetMapping("/ai/model-status")
    public Map<String, Object> aiModelStatus() {
        return operationsService.getAiModelStatus();
    }

    @GetMapping("/rca")
    public Map<String, Object> rootCauseAnalysis(@RequestParam(value = "incidentId", required = false) String incidentId) {
        return operationsService.getRootCauseAnalysisData(incidentId);
    }
}
