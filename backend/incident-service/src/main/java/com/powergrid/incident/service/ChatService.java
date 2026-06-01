package com.powergrid.incident.service;

import com.powergrid.incident.model.ChatMessage;
import com.powergrid.incident.repository.ChatMessageRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final RestTemplate restTemplate = new RestTemplate();
    private final String messagingContactsEndpoint;

    public ChatService(
            ChatMessageRepository chatMessageRepository,
            @Value("${app.auth.messaging-contacts-endpoint:http://localhost:8080/api/v1/auth/messaging/contacts}") String messagingContactsEndpoint
    ) {
        this.chatMessageRepository = chatMessageRepository;
        this.messagingContactsEndpoint = messagingContactsEndpoint;
    }

    public Map<String, Object> getInbox(String requesterEmail, String requesterRole, String requesterName) {
        String selfEmail = requireEmail(requesterEmail);
        String selfName = requesterName == null || requesterName.isBlank() ? selfEmail : requesterName.trim();

        List<Map<String, String>> contacts = fetchMessagingContacts(selfEmail, requesterRole);
        List<ChatMessage> messages = chatMessageRepository.findAllForUser(selfEmail);

        Map<String, Map<String, Object>> conversations = new LinkedHashMap<>();

        for (Map<String, String> contact : contacts) {
            String contactEmail = contact.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
            if (contactEmail.isEmpty() || contactEmail.equals(selfEmail)) continue;
            conversations.put(contactEmail, emptyConversation(contact));
        }

        Map<String, List<ChatMessage>> byPeer = messages.stream()
                .collect(Collectors.groupingBy(message -> otherPartyEmail(message, selfEmail)));

        for (Map.Entry<String, List<ChatMessage>> entry : byPeer.entrySet()) {
            String otherEmail = entry.getKey();
            if (otherEmail.isEmpty()) continue;
            List<ChatMessage> thread = entry.getValue();
            Map<String, Object> row = conversations.computeIfAbsent(
                    otherEmail,
                    key -> emptyConversation(contactFromMessage(thread.get(0), otherEmail, selfEmail))
            );
            ChatMessage latest = thread.stream()
                    .max(Comparator.comparing(ChatMessage::getCreatedAt))
                    .orElse(thread.get(0));
            row.put("lastMessage", latest.getContent());
            row.put("lastMessageAt", latest.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
            row.put("lastMessagePreview", preview(latest.getContent()));
            row.put("lastSenderEmail", latest.getSenderEmail().toLowerCase(Locale.ROOT));
            long unread = thread.stream()
                    .filter(message -> message.getRecipientEmail().equalsIgnoreCase(selfEmail) && !message.isReadByRecipient())
                    .count();
            row.put("unreadCount", (int) unread);
            if (row.get("contactName") == null || ((String) row.get("contactName")).isBlank()) {
                row.put("contactName", latest.getSenderEmail().equalsIgnoreCase(otherEmail)
                        ? latest.getSenderName()
                        : latest.getRecipientName());
            }
        }

        List<Map<String, Object>> inbox = conversations.values().stream()
                .sorted(Comparator
                        .comparing((Map<String, Object> row) -> (String) row.getOrDefault("lastMessageAt", ""))
                        .reversed()
                        .thenComparing(row -> (String) row.getOrDefault("contactName", "")))
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("inbox", inbox);
        response.put("unreadTotal", inbox.stream().mapToInt(row -> (int) row.getOrDefault("unreadCount", 0)).sum());
        response.put("currentUser", Map.of("email", selfEmail, "name", selfName));
        return response;
    }

    public Map<String, Object> getThread(String requesterEmail, String requesterRole, String withEmail) {
        String selfEmail = requireEmail(requesterEmail);
        String peerEmail = requireEmail(withEmail);
        ensureCanMessage(selfEmail, requesterRole, peerEmail);

        List<Map<String, Object>> thread = chatMessageRepository.findThread(selfEmail, peerEmail).stream()
                .map(this::toMessageMap)
                .toList();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("withEmail", peerEmail);
        response.put("messages", thread);
        return response;
    }

    @Transactional
    public Map<String, Object> sendMessage(
            String requesterEmail,
            String requesterRole,
            String requesterName,
            Map<String, String> payload
    ) {
        String selfEmail = requireEmail(requesterEmail);
        String recipientEmail = requireEmail(payload.get("recipientEmail"));
        String content = payload.getOrDefault("content", "").trim();
        if (content.isEmpty()) {
            throw new IllegalArgumentException("Message cannot be empty.");
        }
        if (content.length() > 4000) {
            throw new IllegalArgumentException("Message is too long (max 4000 characters).");
        }
        if (selfEmail.equals(recipientEmail)) {
            throw new IllegalArgumentException("You cannot message yourself.");
        }

        ensureCanMessage(selfEmail, requesterRole, recipientEmail);

        Map<String, String> recipient = findContact(selfEmail, requesterRole, recipientEmail)
                .orElseThrow(() -> new SecurityException("Recipient is not in your contacts list."));

        ChatMessage message = new ChatMessage();
        message.setSenderEmail(selfEmail);
        message.setSenderName(requesterName == null || requesterName.isBlank() ? selfEmail : requesterName.trim());
        message.setRecipientEmail(recipientEmail);
        message.setRecipientName(recipient.getOrDefault("name", recipientEmail));
        message.setContent(content);
        String incidentRef = payload.get("incidentReference");
        if (incidentRef != null && !incidentRef.isBlank()) {
            message.setIncidentReference(incidentRef.trim());
        }
        message.setReadByRecipient(false);

        ChatMessage saved = chatMessageRepository.save(message);
        return toMessageMap(saved);
    }

    @Transactional
    public Map<String, String> markThreadRead(String requesterEmail, String requesterRole, String withEmail) {
        String selfEmail = requireEmail(requesterEmail);
        String peerEmail = requireEmail(withEmail);
        ensureCanMessage(selfEmail, requesterRole, peerEmail);
        chatMessageRepository.markThreadRead(selfEmail, peerEmail);
        return Map.of("message", "Marked as read.");
    }

    private Map<String, Object> emptyConversation(Map<String, String> contact) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("contactEmail", contact.getOrDefault("email", "").toLowerCase(Locale.ROOT));
        row.put("contactName", contact.getOrDefault("name", contact.getOrDefault("email", "")));
        row.put("contactRole", contact.getOrDefault("role", ""));
        row.put("lastMessage", "");
        row.put("lastMessagePreview", "");
        row.put("lastMessageAt", "");
        row.put("lastSenderEmail", "");
        row.put("unreadCount", 0);
        return row;
    }

    private Map<String, String> contactFromMessage(ChatMessage message, String otherEmail, String selfEmail) {
        Map<String, String> contact = new LinkedHashMap<>();
        contact.put("email", otherEmail);
        if (message.getSenderEmail().equalsIgnoreCase(otherEmail)) {
            contact.put("name", message.getSenderName());
        } else {
            contact.put("name", message.getRecipientName());
        }
        contact.put("role", "");
        return contact;
    }

    private Map<String, Object> toMessageMap(ChatMessage message) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", message.getId().toString());
        row.put("senderEmail", message.getSenderEmail().toLowerCase(Locale.ROOT));
        row.put("senderName", message.getSenderName());
        row.put("recipientEmail", message.getRecipientEmail().toLowerCase(Locale.ROOT));
        row.put("recipientName", message.getRecipientName());
        row.put("content", message.getContent());
        row.put("incidentReference", message.getIncidentReference());
        row.put("createdAt", message.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
        row.put("readByRecipient", message.isReadByRecipient());
        return row;
    }

    private String otherPartyEmail(ChatMessage message, String selfEmail) {
        if (message.getSenderEmail().equalsIgnoreCase(selfEmail)) {
            return message.getRecipientEmail().toLowerCase(Locale.ROOT);
        }
        if (message.getRecipientEmail().equalsIgnoreCase(selfEmail)) {
            return message.getSenderEmail().toLowerCase(Locale.ROOT);
        }
        return "";
    }

    private String preview(String content) {
        String trimmed = content.trim();
        if (trimmed.length() <= 80) return trimmed;
        return trimmed.substring(0, 77) + "...";
    }

    private void ensureCanMessage(String requesterEmail, String requesterRole, String recipientEmail) {
        if (!findContact(requesterEmail, requesterRole, recipientEmail).isPresent()) {
            throw new SecurityException("You are not allowed to message this user.");
        }
    }

    private java.util.Optional<Map<String, String>> findContact(String requesterEmail, String requesterRole, String recipientEmail) {
        return fetchMessagingContacts(requesterEmail, requesterRole).stream()
                .filter(contact -> recipientEmail.equalsIgnoreCase(contact.getOrDefault("email", "").trim()))
                .findFirst();
    }

    private List<Map<String, String>> fetchMessagingContacts(String requesterEmail, String requesterRole) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("X-User-Email", requesterEmail);
            if (requesterRole != null && !requesterRole.isBlank()) {
                headers.set("X-User-Role", requesterRole);
            }
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<List<Map<String, String>>> response = restTemplate.exchange(
                    messagingContactsEndpoint,
                    HttpMethod.GET,
                    entity,
                    new ParameterizedTypeReference<>() {
                    }
            );
            List<Map<String, String>> contacts = response.getBody();
            return contacts == null ? List.of() : contacts;
        } catch (Exception ex) {
            return List.of();
        }
    }

    private String requireEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new SecurityException("Authentication required.");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
