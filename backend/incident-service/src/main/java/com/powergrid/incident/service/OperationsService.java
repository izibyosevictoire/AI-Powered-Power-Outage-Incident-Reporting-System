package com.powergrid.incident.service;

import com.powergrid.incident.model.Incident;
import com.powergrid.incident.repository.IncidentRepository;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class OperationsService {

    private final IncidentRepository incidentRepository;
    private final List<Map<String, Object>> messageHistory = new ArrayList<>();
    private final AtomicLong messageCounter = new AtomicLong(3);

    public OperationsService(IncidentRepository incidentRepository) {
        this.incidentRepository = incidentRepository;
        seedHistory();
    }

    public Map<String, Object> getCommunicationsData() {
        List<Incident> incidents = incidentRepository.findAll().stream()
                .sorted(Comparator.comparing(Incident::getReferenceNumber).reversed())
                .toList();

        List<String> templates = List.of(
                "Your incident {INCIDENT_ID} has been received. Estimated restoration: {ETA}",
                "Our field team has been dispatched to your location. ETA: {ETA}",
                "Power has been restored in your area. Thank you for your patience."
        );

        List<Map<String, String>> incidentOptions = incidents.stream()
                .limit(15)
                .map(item -> Map.of(
                        "id", item.getReferenceNumber(),
                        "label", item.getReferenceNumber() + " - " + item.getIncidentType()
                ))
                .toList();

        Map<String, Object> response = new HashMap<>();
        response.put("templates", templates);
        response.put("history", messageHistory);
        response.put("incidentOptions", incidentOptions);
        return response;
    }

    public Map<String, Object> sendMessage(Map<String, String> request) {
        long id = messageCounter.incrementAndGet();
        String channel = request.getOrDefault("channel", "SMS");
        String incident = request.getOrDefault("incident", "N/A");
        String recipient = request.getOrDefault("recipient", "Affected Customers");
        String content = request.getOrDefault("content", "");
        String now = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"));

        Map<String, Object> message = new LinkedHashMap<>();
        message.put("id", id);
        message.put("type", channel);
        message.put("incident", incident);
        message.put("recipient", recipient);
        message.put("time", now);
        message.put("status", "Sent");
        message.put("content", content);
        messageHistory.add(0, message);

        return message;
    }

    public List<Map<String, Object>> getOutageMapData() {
        return incidentRepository.findAll().stream()
                .map(this::mapOutagePoint)
                .toList();
    }

    public Map<String, Object> getAnalyticsData() {
        List<Incident> incidents = incidentRepository.findAll();
        long total = incidents.size();
        long resolved = incidents.stream().filter(i -> "RESOLVED".equals(i.getStatus().name()) || "CLOSED".equals(i.getStatus().name())).count();
        long open = total - resolved;
        long highPriority = incidents.stream().filter(i -> "HIGH".equals(i.getPriority().name()) || "CRITICAL".equals(i.getPriority().name())).count();

        List<Map<String, Object>> kpis = List.of(
                stat("Total Incidents", String.valueOf(total), "Live records from backend", "green"),
                stat("Open Incidents", String.valueOf(open), "Pending restoration tasks", "orange"),
                stat("Resolved Incidents", String.valueOf(resolved), "Closed lifecycle events", "blue"),
                stat("High Priority", String.valueOf(highPriority), "Critical + High severity", "red")
        );

        Map<String, Integer> byType = new HashMap<>();
        Map<String, Integer> byDistrict = new HashMap<>();
        for (Incident incident : incidents) {
            byType.merge(incident.getIncidentType(), 1, Integer::sum);
            byDistrict.merge(incident.getDistrict() == null || incident.getDistrict().isBlank() ? "Unknown" : incident.getDistrict(), 1, Integer::sum);
        }

        List<Map<String, Object>> typeDistribution = byType.entrySet().stream()
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("value", entry.getValue());
                    return row;
                })
                .toList();

        List<Map<String, Object>> districtBars = byDistrict.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(entry -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("name", entry.getKey());
                    row.put("value", entry.getValue());
                    return row;
                })
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("kpis", kpis);
        response.put("incidentTypes", typeDistribution);
        response.put("districtBars", districtBars);
        response.put("incidentVolume", mockVolumeTrend(total));
        return response;
    }

    public Map<String, Object> getKnowledgeBaseData() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("articles", List.of(
                article("What to do during a power outage", "Customer Guide", 1245),
                article("How to report an outage", "Getting Started", 987),
                article("Understanding voltage fluctuations", "Technical", 654),
                article("Safety tips during electrical work", "Safety", 532)
        ));
        response.put("faqs", List.of(
                Map.of("q", "How long do outages usually last?", "a", "Most incidents are resolved within 2-4 hours depending on root cause."),
                Map.of("q", "Will I be notified when power returns?", "a", "Yes, restoration updates are sent through SMS and email."),
                Map.of("q", "Can I track my incident online?", "a", "Use your incident reference number in the Incidents section.")
        ));
        response.put("categories", List.of("All Articles", "Customer Guide", "Getting Started", "Technical", "Safety"));
        return response;
    }

    public Map<String, Object> getResourceDispatchData() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("teams", List.of(
                team("Team Alpha", "John Kalisa", "On Site", "Kimironko", 92, 0),
                team("Team Beta", "Mary Uwase", "En Route", "Remera", 78, 12),
                team("Team Gamma", "Peter Nkusi", "On Site", "Musanze", 88, 0),
                team("Team Delta", "Sarah Mukamana", "Available", "Kigali Base", 36, 18),
                team("Team Epsilon", "Eric Niyonzima", "Available", "Nyagatare", 44, 26)
        ));
        response.put("vehicles", List.of(
                vehicle("Utility Truck 001", "In Use", "Kimironko", 91),
                vehicle("Utility Truck 004", "Available", "Kigali Base", 59),
                vehicle("Utility Truck 005", "Maintenance", "Workshop", 34),
                vehicle("Crane Vehicle 001", "Available", "Kigali Base", 61),
                vehicle("Response Van 007", "Available", "Nyagatare", 48)
        ));
        response.put("dispatchHistory", List.of(
                dispatch("DSP-1123", "INC-2024-0031", "Team Beta", "12 min", "08:14", "Confirmed"),
                dispatch("DSP-1122", "INC-2024-0030", "Team Gamma", "On Site", "07:52", "In Progress")
        ));
        return response;
    }

    private Map<String, Object> mapOutagePoint(Incident incident) {
        double[] coordinates = resolveCoordinates(incident);
        String severity = switch (incident.getPriority().name()) {
            case "CRITICAL" -> "critical";
            case "HIGH" -> "high";
            default -> "medium";
        };

        Map<String, Object> point = new LinkedHashMap<>();
        point.put("id", incident.getReferenceNumber());
        point.put("area", incident.getDistrict() == null || incident.getDistrict().isBlank() ? incident.getLocation() : incident.getDistrict());
        point.put("severity", severity);
        point.put("customers", incident.getAffectedCustomers());
        point.put("position", List.of(coordinates[0], coordinates[1]));
        return point;
    }

    private double[] resolveCoordinates(Incident incident) {
        String combined = (incident.getLocation() + " " + (incident.getDistrict() == null ? "" : incident.getDistrict())).toLowerCase(Locale.ROOT);
        if (combined.contains("kigali") || combined.contains("gasabo") || combined.contains("kicukiro") || combined.contains("nyarugenge")) {
            return new double[]{-1.9441, 30.0619};
        }
        if (combined.contains("musanze")) return new double[]{-1.4998, 29.6342};
        if (combined.contains("huye")) return new double[]{-2.5967, 29.7394};
        if (combined.contains("nyagatare")) return new double[]{-1.2986, 30.3262};
        return new double[]{-1.9441, 30.0619};
    }

    private Map<String, Object> stat(String title, String value, String hint, String tone) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("title", title);
        item.put("value", value);
        item.put("hint", hint);
        item.put("tone", tone);
        return item;
    }

    private List<Map<String, Object>> mockVolumeTrend(long total) {
        int base = Math.max((int) total / 7, 4);
        return List.of(
                volume("Mon", base + 2, base + 1),
                volume("Tue", base + 4, base + 3),
                volume("Wed", base + 3, base + 4),
                volume("Thu", base + 5, base + 4),
                volume("Fri", base + 4, base + 3),
                volume("Sat", base + 1, base + 2),
                volume("Sun", base, base + 1)
        );
    }

    private Map<String, Object> volume(String day, int reported, int resolved) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("day", day);
        row.put("reported", reported);
        row.put("resolved", resolved);
        return row;
    }

    private Map<String, Object> article(String title, String category, int views) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("title", title);
        row.put("category", category);
        row.put("views", views);
        return row;
    }

    private Map<String, Object> team(String name, String lead, String status, String location, int workload, int etaMinutes) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("name", name);
        row.put("lead", lead);
        row.put("status", status);
        row.put("location", location);
        row.put("workload", workload);
        row.put("etaMinutes", etaMinutes);
        row.put("busy", !"Available".equals(status));
        return row;
    }

    private Map<String, Object> vehicle(String name, String status, String location, int utilization) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("name", name);
        row.put("status", status);
        row.put("location", location);
        row.put("utilization", utilization);
        return row;
    }

    private Map<String, Object> dispatch(String id, String incident, String team, String eta, String time, String status) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", id);
        row.put("incident", incident);
        row.put("team", team);
        row.put("eta", eta);
        row.put("time", time);
        row.put("status", status);
        return row;
    }

    private void seedHistory() {
        messageHistory.add(dispatchMessage(1, "SMS", "INC-2024-0032", "Jean Uwamahoro", "14:35", "Delivered"));
        messageHistory.add(dispatchMessage(2, "Broadcast SMS", "INC-2024-0032", "245 customers", "14:40", "Delivered"));
        messageHistory.add(dispatchMessage(3, "Email", "INC-2024-0031", "Mary Uwimana", "15:10", "Sent"));
    }

    private Map<String, Object> dispatchMessage(long id, String type, String incident, String recipient, String time, String status) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", id);
        row.put("type", type);
        row.put("incident", incident);
        row.put("recipient", recipient);
        row.put("time", time);
        row.put("status", status);
        return row;
    }
}
