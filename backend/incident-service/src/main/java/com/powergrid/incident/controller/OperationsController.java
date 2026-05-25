package com.powergrid.incident.controller;

import com.powergrid.incident.service.OperationsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/operations")
public class OperationsController {

    private final OperationsService operationsService;

    public OperationsController(OperationsService operationsService) {
        this.operationsService = operationsService;
    }

    @GetMapping("/communications")
    public Map<String, Object> communications() {
        return operationsService.getCommunicationsData();
    }

    @PostMapping("/communications/send")
    public Map<String, Object> sendMessage(@RequestBody Map<String, String> payload) {
        return operationsService.sendMessage(payload);
    }

    @GetMapping("/map/outages")
    public List<Map<String, Object>> outages() {
        return operationsService.getOutageMapData();
    }

    @GetMapping("/analytics")
    public Map<String, Object> analytics(@RequestHeader(value = "X-User-Email", required = false) String requesterEmail) {
        operationsService.ensureAdministrator(requesterEmail);
        return operationsService.getAnalyticsData();
    }

    @GetMapping("/reports/overall")
    public Map<String, Object> overallReports(@RequestHeader(value = "X-User-Email", required = false) String requesterEmail) {
        operationsService.ensureAdministrator(requesterEmail);
        return operationsService.getOverallReportsData();
    }

    @GetMapping("/knowledge-base")
    public Map<String, Object> knowledgeBase() {
        return operationsService.getKnowledgeBaseData();
    }

    @GetMapping("/resources")
    public Map<String, Object> resources() {
        return operationsService.getResourceDispatchData();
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
    public Map<String, Object> predictive(@RequestHeader(value = "X-User-Email", required = false) String requesterEmail) {
        operationsService.ensureAdministrator(requesterEmail);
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
