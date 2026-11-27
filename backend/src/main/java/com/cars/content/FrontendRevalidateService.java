package com.cars.content;

import com.cars.car.Car;
import com.cars.common.SlugService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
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

    private static final Map<String, String> PAGE_PATHS = Map.ofEntries(
            Map.entry("about", "/haqqimizda"),
            Map.entry("contact", "/elaqe"),
            Map.entry("faq", "/komek/tez-tez-verilen-suallar"),
            Map.entry("terms", "/sehifeler/istifade-shertleri"),
            Map.entry("privacy", "/sehifeler/mexfilik"),
            Map.entry("cookies", "/huquqi/kukiler"),
            Map.entry("safety", "/komek/alici-tehlukesizliyi"),
            Map.entry("posting-rules", "/sehifeler/qaydalar"),
            Map.entry("dealers-help", "/komek/avtosalonlar"),
            Map.entry("law", "/sehifeler/qanunlar"),
            Map.entry("order-recommendations", "/sehifeler/sifarish-meslehetleri")
    );

    private final SlugService slugService;
    private final FrontendRevalidateClient client;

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
        paths.add("/elanlar");

        if (slug != null && !slug.isBlank()) {
            paths.add("/elanlar/" + slug);
            tags.add("car:" + slug);
        }

        String makeSlug = slugService.toSlug(make);
        if (make != null && !make.isBlank() && !"listing".equals(makeSlug)) {
            paths.add("/elanlar/marka/" + makeSlug);
            tags.add("hub:make:" + makeSlug);
            String modelSlug = slugService.toSlug(model);
            if (model != null && !model.isBlank() && !"listing".equals(modelSlug)) {
                paths.add("/elanlar/marka/" + makeSlug + "/" + modelSlug);
                tags.add("hub:model:" + makeSlug + "/" + modelSlug);
            }
        }

        String citySlug = slugService.toSlug(location);
        if (location != null && !location.isBlank() && !"listing".equals(citySlug)) {
            paths.add("/elanlar/sheher/" + citySlug);
            tags.add("hub:city:" + citySlug);
        }

        revalidate(new ArrayList<>(paths), new ArrayList<>(tags));
    }

    /**
     * A salon's public pages. Before 2026-11-16 nothing told the frontend when a salon went live, was
     * taken offline, blocked, deleted or got an approved profile change — the directory and the salon
     * page kept the old state until their 60s fallback ran out (and showed it once more after that).
     * `cars` too: the salon's state decides which of its listings show and with which badge.
     */
    public void revalidateDealer(String slug) {
        List<String> paths = new ArrayList<>();
        paths.add("/avtosalonlar");
        if (slug != null && !slug.isBlank()) {
            paths.add("/avtosalonlar/" + slug);
        }
        revalidate(paths, List.of("dealers", "cars", "seo:sitemap"));
    }

    public void revalidatePath(String path) {
        if (path == null || path.isBlank()) {
            return;
        }
        revalidate(List.of(path), List.of());
    }

    /**
     * Asks the public site to drop the given cached paths/tags — once the caller's transaction has
     * committed (immediately when there is none), and on revalidateExecutor, so the caller never
     * waits for the site. A rolled-back transaction revalidates nothing.
     *
     * @param paths public page paths, e.g. "/elanlar/toyota-camry-2019-1"
     * @param tags  Next cache tags, e.g. "cars", "car:{slug}"
     * @example revalidate(List.of("/elanlar"), List.of("cars"))
     */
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
                    .fromHttpUrl(frontendUrl + "/api/revalidate");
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
            String url = builder.toUriString();
            afterCommit(() -> dispatch(url));
        } catch (Exception e) {
            log.warn("Frontend revalidate not scheduled (paths={} tags={}): {}", paths, tags, e.toString());
        }
    }

    /**
     * afterCompletion(COMMITTED), not afterCommit: callers such as CarService#revalidateExpired
     * already run inside another synchronization's afterCommit, where a newly registered
     * afterCommit is never invoked — afterCompletion still is.
     */
    private static void afterCommit(Runnable task) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            task.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_COMMITTED) {
                    task.run();
                }
            }
        });
    }

    private void dispatch(String url) {
        try {
            client.post(url, revalidateSecret);
        } catch (Exception e) {
            // revalidateExecutor queue full / shutting down — the 60 s page fallback still applies
            log.warn("Frontend revalidate dropped ({}): {}", url, e.toString());
        }
    }
}
