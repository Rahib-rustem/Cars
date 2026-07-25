package com.cars.content;

import com.cars.car.Car;
import com.cars.common.SlugService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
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

    private final SlugService slugService;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    @Value("${app.frontend.revalidate-secret:}")
    private String revalidateSecret;

    public void revalidatePage(String pageId) {
        String path = PAGE_PATHS.get(pageId);
        if (path == null) {
            return;
        }
        revalidate(List.of(path), List.of());
    }

    /** Prefer this overload so make/model/city hubs invalidate with the listing. */
    public void revalidateCarListing(Car car) {
        if (car == null) {
            return;
        }
        revalidateCarListing(car.getSlug(), car.getMake(), car.getModel(), car.getLocation());
    }

    public void revalidateCarListing(String slug) {
        revalidateCarListing(slug, null, null, null);
    }

    public void revalidateCarListing(String slug, String make, String model, String location) {
        Set<String> paths = new LinkedHashSet<>();
        Set<String> tags = new LinkedHashSet<>();

        tags.add("cars");
        tags.add("seo:sitemap");
        tags.add("seo:hubs");
        paths.add("/");
        paths.add("/cars");

        if (slug != null && !slug.isBlank()) {
            paths.add("/cars/" + slug);
            tags.add("car:" + slug);
        }

        String makeSlug = slugService.toSlug(make);
        if (make != null && !make.isBlank() && !"listing".equals(makeSlug)) {
            paths.add("/cars/make/" + makeSlug);
            tags.add("hub:make:" + makeSlug);
            String modelSlug = slugService.toSlug(model);
            if (model != null && !model.isBlank() && !"listing".equals(modelSlug)) {
                paths.add("/cars/make/" + makeSlug + "/" + modelSlug);
                tags.add("hub:model:" + makeSlug + "/" + modelSlug);
            }
        }

        String citySlug = slugService.toSlug(location);
        if (location != null && !location.isBlank() && !"listing".equals(citySlug)) {
            paths.add("/cars/city/" + citySlug);
            tags.add("hub:city:" + citySlug);
        }

        revalidate(new ArrayList<>(paths), new ArrayList<>(tags));
    }

    public void revalidatePath(String path) {
        if (path == null || path.isBlank()) {
            return;
        }
        revalidate(List.of(path), List.of());
    }

    public void revalidate(List<String> paths, List<String> tags) {
        if (revalidateSecret == null || revalidateSecret.isBlank()) {
            log.warn("Frontend revalidate skipped — app.frontend.revalidate-secret is empty");
            return;
        }
        if ((paths == null || paths.isEmpty()) && (tags == null || tags.isEmpty())) {
            return;
        }
        try {
            UriComponentsBuilder builder = UriComponentsBuilder
                    .fromHttpUrl(frontendUrl + "/api/revalidate")
                    .queryParam("secret", revalidateSecret);
            if (paths != null) {
                for (String path : paths) {
                    if (path != null && !path.isBlank()) {
                        builder.queryParam("path", path);
                    }
                }
            }
            if (tags != null) {
                for (String tag : tags) {
                    if (tag != null && !tag.isBlank()) {
                        builder.queryParam("tag", tag);
                    }
                }
            }
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            REST.postForEntity(builder.toUriString(), new HttpEntity<>("{}", headers), Map.class);
            log.info("Triggered frontend revalidate paths={} tags={}", paths, tags);
        } catch (Exception e) {
            log.warn("Frontend revalidate failed: {}", e.getMessage());
        }
    }
}
