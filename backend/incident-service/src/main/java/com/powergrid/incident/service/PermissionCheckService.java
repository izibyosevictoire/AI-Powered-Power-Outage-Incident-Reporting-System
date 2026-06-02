package com.powergrid.incident.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class PermissionCheckService {

    private static final Logger log = LoggerFactory.getLogger(PermissionCheckService.class);

    private final RestTemplate restTemplate = new RestTemplate();
    private final String permissionCheckEndpoint;

    public PermissionCheckService(
            @Value("${app.auth.permission-check-endpoint:http://localhost:8081/api/v1/auth/permissions/check}") String permissionCheckEndpoint
    ) {
        this.permissionCheckEndpoint = permissionCheckEndpoint;
    }

    public void requirePermission(String requesterEmail, String permissionKey, String deniedMessage) {
        if (requesterEmail == null || requesterEmail.isBlank()) {
            throw new SecurityException("Unauthorized: missing requester identity.");
        }
        if (!isAllowed(requesterEmail, permissionKey)) {
            throw new SecurityException(deniedMessage == null || deniedMessage.isBlank()
                    ? "Forbidden: you do not have permission for this action."
                    : deniedMessage);
        }
    }

    public boolean isAllowed(String requesterEmail, String permissionKey) {
        if (requesterEmail == null || requesterEmail.isBlank() || permissionKey == null || permissionKey.isBlank()) {
            return false;
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("X-User-Email", requesterEmail.trim());
            String url = UriComponentsBuilder.fromUriString(permissionCheckEndpoint)
                    .queryParam("key", permissionKey.trim())
                    .toUriString();
            ResponseEntity<java.util.Map> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    new HttpEntity<>(headers),
                    java.util.Map.class
            );
            Object allowed = response.getBody() == null ? null : response.getBody().get("allowed");
            return Boolean.TRUE.equals(allowed);
        } catch (RestClientException ex) {
            log.warn("Permission check failed for {} ({}): {}", requesterEmail, permissionKey, ex.getMessage());
            return false;
        }
    }
}
