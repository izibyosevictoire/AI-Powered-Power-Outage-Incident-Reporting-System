package com.powergrid.incident.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

@Service
public class KnowledgeBaseService {

    private final Map<String, Object> catalog;
    private final Map<String, AtomicInteger> viewCounts = new ConcurrentHashMap<>();

    public KnowledgeBaseService() {
        ObjectMapper mapper = new ObjectMapper();
        try (InputStream input = new ClassPathResource("knowledge-base.json").getInputStream()) {
            catalog = mapper.readValue(input, new TypeReference<>() {});
            seedViewCounts();
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to load knowledge-base.json", exception);
        }
    }

    public Map<String, Object> getKnowledgeBase() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("intro", catalog.getOrDefault("intro", ""));
        response.put("categories", catalog.getOrDefault("categories", List.of()));
        response.put("articles", enrichArticles(listMaps(catalog.get("articles"))));
        response.put("faqs", catalog.getOrDefault("faqs", List.of()));
        return response;
    }

    public Map<String, Object> getArticle(String articleId) {
        String normalizedId = articleId == null ? "" : articleId.trim();
        List<Map<String, Object>> articles = listMaps(catalog.get("articles"));
        for (Map<String, Object> article : articles) {
            if (normalizedId.equals(String.valueOf(article.get("id")))) {
                viewCounts.computeIfAbsent(normalizedId, key -> new AtomicInteger(0)).incrementAndGet();
                Map<String, Object> enriched = new LinkedHashMap<>(article);
                enriched.put("views", viewCounts.get(normalizedId).get());
                return enriched;
            }
        }
        throw new IllegalArgumentException("Knowledge base article not found.");
    }

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> listMaps(Object raw) {
        if (!(raw instanceof List<?> list)) {
            return List.of();
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object item : list) {
            if (item instanceof Map<?, ?> map) {
                Map<String, Object> row = new LinkedHashMap<>();
                map.forEach((key, value) -> row.put(String.valueOf(key), value));
                result.add(row);
            }
        }
        return result;
    }

    private List<Map<String, Object>> enrichArticles(List<Map<String, Object>> articles) {
        return articles.stream().map(article -> {
            String id = String.valueOf(article.get("id"));
            Map<String, Object> row = new LinkedHashMap<>(article);
            row.put("views", viewCounts.getOrDefault(id, new AtomicInteger(0)).get());
            return row;
        }).collect(Collectors.toList());
    }

    private void seedViewCounts() {
        for (Map<String, Object> article : listMaps(catalog.get("articles"))) {
            String id = String.valueOf(article.get("id"));
            viewCounts.put(id, new AtomicInteger(0));
        }
    }
}
