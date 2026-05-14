package com.powergrid.auth.controller;

import com.powergrid.auth.dto.AuthResponse;
import com.powergrid.auth.dto.LoginRequest;
import com.powergrid.auth.dto.RegisterRequest;
import com.powergrid.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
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

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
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
}
