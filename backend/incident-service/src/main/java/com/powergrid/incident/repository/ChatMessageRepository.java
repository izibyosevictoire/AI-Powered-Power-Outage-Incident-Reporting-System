package com.powergrid.incident.repository;

import com.powergrid.incident.model.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {

    @Query("""
            SELECT m FROM ChatMessage m
            WHERE (LOWER(m.senderEmail) = LOWER(:email) OR LOWER(m.recipientEmail) = LOWER(:email))
            ORDER BY m.createdAt DESC
            """)
    List<ChatMessage> findAllForUser(@Param("email") String email);

    @Query("""
            SELECT m FROM ChatMessage m
            WHERE (LOWER(m.senderEmail) = LOWER(:a) AND LOWER(m.recipientEmail) = LOWER(:b))
               OR (LOWER(m.senderEmail) = LOWER(:b) AND LOWER(m.recipientEmail) = LOWER(:a))
            ORDER BY m.createdAt ASC
            """)
    List<ChatMessage> findThread(@Param("a") String emailA, @Param("b") String emailB);

    @Modifying
    @Query("""
            UPDATE ChatMessage m SET m.readByRecipient = true
            WHERE LOWER(m.recipientEmail) = LOWER(:recipient)
              AND LOWER(m.senderEmail) = LOWER(:sender)
              AND m.readByRecipient = false
            """)
    int markThreadRead(@Param("recipient") String recipientEmail, @Param("sender") String senderEmail);
}
