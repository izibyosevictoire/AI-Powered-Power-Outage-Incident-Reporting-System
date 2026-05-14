package com.powergrid.incident.controller;

import com.powergrid.incident.service.OperationsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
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
    public Map<String, Object> analytics() {
        return operationsService.getAnalyticsData();
    }

    @GetMapping("/knowledge-base")
    public Map<String, Object> knowledgeBase() {
        return operationsService.getKnowledgeBaseData();
    }

    @GetMapping("/resources")
    public Map<String, Object> resources() {
        return operationsService.getResourceDispatchData();
    }
}
