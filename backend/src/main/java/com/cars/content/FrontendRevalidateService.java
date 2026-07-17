package com.cars.content;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Slf4j
@Service
public class FrontendRevalidateService {

    private static final RestTemplate REST = new RestTemplate();

    private static final Map<String, String> PAGE_PATHS = Map.ofEntries(
            Map.entry("about", "/about"),
            Map.entry("contact", "/contact"),
            Map.entry("faq", "/help/popular_questions"),
            Map.entry("terms", "/pages/terms-and-conditions"),
            Map.entry("privacy", "/pages/privacy"),
            Map.entry("cookies", "/legal/cookies"),
            Map.entry("safety", "/help/safety"),
            Map.entry("posting-rules", "/pages/rules"),
            Map.entry("dealers-help", "/help/dealers"),
            Map.entry("law", "/pages/law"),
            Map.entry("order-recommendations", "/pages/order-recommendations")
    );

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    @Value("${app.frontend.revalidate-secret:}")
    private String revalidateSecret;

    public void revalidatePage(String pageId) {
        String path = PAGE_PATHS.get(pageId);
        if (path == null) {
            return;
        }
        revalidatePath(path);
    }

    public void revalidateCarListing(String slug) {
        if (slug == null || slug.isBlank()) {
            return;
        }
        revalidatePath("/cars/" + slug);
        revalidatePath("/cars");
    }

    public void revalidatePath(String path) {
        if (revalidateSecret == null || revalidateSecret.isBlank() || path == null || path.isBlank()) {
            return;
        }
        try {
            String url = frontendUrl + "/api/revalidate?secret=" + revalidateSecret + "&path=" + path;
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            REST.postForEntity(url, new HttpEntity<>("{}", headers), Map.class);
            log.info("Triggered frontend revalidate for {}", path);
        } catch (Exception e) {
            log.warn("Frontend revalidate failed for {}: {}", path, e.getMessage());
        }
    }
}
