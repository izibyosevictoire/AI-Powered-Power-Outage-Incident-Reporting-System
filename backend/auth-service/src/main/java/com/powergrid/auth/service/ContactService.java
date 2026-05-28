package com.powergrid.auth.service;

import com.powergrid.auth.dto.ContactRequest;
import com.powergrid.auth.model.ContactMessage;
import com.powergrid.auth.repository.ContactMessageRepository;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class ContactService {

    private final ContactMessageRepository contactMessageRepository;
    private final JavaMailSender mailSender;
    private final String inboxEmail;
    private final String fromEmailAddress;
    private final String fromDisplayName;

    public ContactService(
            ContactMessageRepository contactMessageRepository,
            JavaMailSender mailSender,
            @Value("${app.auth.contact.inbox:}") String inboxEmail,
            @Value("${app.auth.email-verification.from:}") String fromEmailAddress,
            @Value("${app.auth.email-verification.from-name:PowerGrid}") String fromDisplayName
    ) {
        this.contactMessageRepository = contactMessageRepository;
        this.mailSender = mailSender;
        this.inboxEmail = inboxEmail == null ? "" : inboxEmail.trim();
        this.fromEmailAddress = fromEmailAddress == null ? "" : fromEmailAddress.trim();
        this.fromDisplayName = fromDisplayName == null ? "PowerGrid" : fromDisplayName.trim();
    }

    public Map<String, String> submitContact(ContactRequest request) {
        ContactMessage saved = contactMessageRepository.save(toEntity(request));
        notifyInbox(saved);
        sendConfirmation(saved);
        return Map.of(
                "message",
                "Thank you for contacting PowerGrid. We received your message and will respond soon."
        );
    }

    private ContactMessage toEntity(ContactRequest request) {
        ContactMessage message = new ContactMessage();
        message.setFullName(request.getName().trim());
        message.setEmail(request.getEmail().trim().toLowerCase());
        message.setSubject(request.getSubject().trim());
        message.setMessage(request.getMessage().trim());
        return message;
    }

    private void notifyInbox(ContactMessage contact) {
        if (fromEmailAddress.isBlank() || inboxEmail.isBlank()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
            helper.setTo(inboxEmail);
            helper.setReplyTo(contact.getEmail());
            helper.setSubject("[PowerGrid Contact] " + contact.getSubject());
            helper.setText(String.join("\n",
                    "New contact form submission",
                    "",
                    "From: " + contact.getFullName(),
                    "Email: " + contact.getEmail(),
                    "Subject: " + contact.getSubject(),
                    "",
                    "Message:",
                    contact.getMessage(),
                    "",
                    "Message ID: " + contact.getId(),
                    "Received: " + contact.getCreatedAt()), false);
            mailSender.send(message);
        } catch (Exception ignored) {
            // Message is stored even if email delivery fails.
        }
    }

    private void sendConfirmation(ContactMessage contact) {
        if (fromEmailAddress.isBlank()) {
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(fromEmailAddress, fromDisplayName));
            helper.setTo(contact.getEmail());
            helper.setSubject("We received your message — PowerGrid");
            helper.setText(String.join("\n",
                    "Hello " + contact.getFullName() + ",",
                    "",
                    "Thank you for contacting PowerGrid. We received your message regarding:",
                    contact.getSubject(),
                    "",
                    "Our team will review it and get back to you as soon as possible.",
                    "",
                    "PowerGrid Support"), false);
            mailSender.send(message);
        } catch (Exception ignored) {
            // Confirmation email is optional.
        }
    }
}
