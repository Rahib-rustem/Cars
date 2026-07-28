package com.cars.content;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.content.dto.*;
import com.cars.user.User;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ContentPageService {

    private static final Set<String> VALID_PAGE_IDS = Set.of(
            "about", "contact", "faq", "terms", "privacy", "cookies",
            "safety", "posting-rules", "dealers-help", "law", "order-recommendations"
    );

    private static final Set<String> VALID_LOCALES = Set.of("az", "en", "ru");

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

    private final ContentPageRepository contentPageRepository;
    private final ContentPageRevisionRepository revisionRepository;
    private final PlatformSettingRepository platformSettingRepository;
    private final ObjectMapper objectMapper;
    private final FrontendRevalidateService frontendRevalidateService;

    /** Fingerprint of last classpath seed applied to CMS rows. */
    static final String SEED_APPLIED_HASH_KEY = "content.seed.applied_hash";

    @Transactional(readOnly = true)
    public ContentPageResponse getPublished(String pageId, String locale) {
        validatePageId(pageId);
        validateLocale(locale);
        ContentPage page = contentPageRepository
                .findByPageIdAndLocaleAndStatus(pageId, locale, ContentPageStatus.PUBLISHED)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_PAGE_NOT_FOUND, "pageId", pageId));
        return toResponse(page);
    }

    @Transactional(readOnly = true)
    public List<ContentPageResponse> listAll() {
        return contentPageRepository.findAllByOrderByPageIdAscLocaleAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ContentPageResponse getById(Long id) {
        ContentPage page = contentPageRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_PAGE_NOT_FOUND));
        return toResponse(page);
    }

    @Transactional(readOnly = true)
    public List<ContentPageRevisionResponse> listRevisions(Long id) {
        ContentPage page = contentPageRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_PAGE_NOT_FOUND));
        return revisionRepository.findTop20ByContentPageIdOrderByCreatedAtDesc(page.getId()).stream()
                .map(ContentPageRevisionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ContentSitemapEntry> sitemapEntries() {
        return contentPageRepository.findAllByStatusOrderByPageIdAscLocaleAsc(ContentPageStatus.PUBLISHED).stream()
                // Showroom onboarding guide is temporarily off the public site.
                .filter(page -> !"dealers-help".equals(page.getPageId()))
                .map(page -> ContentSitemapEntry.builder()
                        .pageId(page.getPageId())
                        .locale(page.getLocale())
                        .path(PAGE_PATHS.getOrDefault(page.getPageId(), "/"))
                        .updatedAt(page.getPublishedAt() != null ? page.getPublishedAt() : page.getUpdatedAt())
                        .build())
                .toList();
    }

    @Transactional
    public ContentPageResponse saveDraft(User admin, SaveContentPageRequest request) {
        validatePageId(request.pageId());
        validateLocale(request.locale());
        validateContentJson(request.content());

        ContentPage page = contentPageRepository
                .findByPageIdAndLocale(request.pageId(), request.locale())
                .orElseGet(() -> ContentPage.builder()
                        .pageId(request.pageId())
                        .locale(request.locale())
                        .status(ContentPageStatus.DRAFT)
                        .build());

        page.setContentJson(request.content());
        page.setUpdatedBy(admin);
        if (page.getStatus() == null) {
            page.setStatus(ContentPageStatus.DRAFT);
        }

        ContentPage saved = contentPageRepository.save(page);
        saveRevision(saved, admin, request.revisionNote());
        return toResponse(saved);
    }

    @Transactional
    public ContentPageResponse publish(User admin, Long id) {
        ContentPage page = contentPageRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_PAGE_NOT_FOUND));
        validateContentJson(page.getContentJson());
        page.setStatus(ContentPageStatus.PUBLISHED);
        page.setPublishedAt(LocalDateTime.now());
        page.setUpdatedBy(admin);
        ContentPage saved = contentPageRepository.save(page);
        saveRevision(saved, admin, "Published");
        frontendRevalidateService.revalidatePage(saved.getPageId());
        return toResponse(saved);
    }

    @Transactional
    public ContentPageResponse unpublish(User admin, Long id) {
        ContentPage page = contentPageRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_PAGE_NOT_FOUND));
        page.setStatus(ContentPageStatus.DRAFT);
        page.setUpdatedBy(admin);
        ContentPage saved = contentPageRepository.save(page);
        saveRevision(saved, admin, "Unpublished");
        frontendRevalidateService.revalidatePage(saved.getPageId());
        return toResponse(saved);
    }

    @Transactional
    public ContentPageResponse restoreRevision(User admin, Long pageId, Long revisionId) {
        ContentPage page = contentPageRepository.findById(pageId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_PAGE_NOT_FOUND));
        ContentPageRevision revision = revisionRepository.findById(revisionId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_REVISION_NOT_FOUND));
        if (!revision.getContentPage().getId().equals(page.getId())) {
            throw ApiErrors.badRequest(ErrorCode.CONTENT_REVISION_MISMATCH);
        }
        page.setContentJson(revision.getContentJson());
        page.setUpdatedBy(admin);
        ContentPage saved = contentPageRepository.save(page);
        saveRevision(saved, admin, "Restored revision #" + revisionId);
        return toResponse(saved);
    }

    @Transactional
    public void delete(User admin, Long id) {
        ContentPage page = contentPageRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CONTENT_PAGE_NOT_FOUND));
        String pageId = page.getPageId();
        revisionRepository.deleteByContentPageId(page.getId());
        contentPageRepository.delete(page);
        frontendRevalidateService.revalidatePage(pageId);
    }

    /**
     * Ensure a page+locale row exists. If missing, load seed JSON (or minimal draft).
     * Idempotent — safe to call when opening admin editor.
     */
    @Transactional
    public ContentPageResponse ensurePage(User admin, String pageId, String locale) {
        validatePageId(pageId);
        validateLocale(locale);
        return contentPageRepository.findByPageIdAndLocale(pageId, locale)
                .map(this::toResponse)
                .orElseGet(() -> createFromSeed(admin, pageId, locale));
    }

    /**
     * Ensure every known page × locale exists (fills gaps after partial seed).
     */
    @Transactional
    public int ensureAllPages(User admin) {
        int created = 0;
        for (String pageId : VALID_PAGE_IDS) {
            for (String locale : VALID_LOCALES) {
                if (contentPageRepository.findByPageIdAndLocale(pageId, locale).isEmpty()) {
                    createFromSeed(admin, pageId, locale);
                    created++;
                }
            }
        }
        return created;
    }

    private ContentPageResponse createFromSeed(User admin, String pageId, String locale) {
        JsonNode content = loadSeedContent(pageId, locale);
        ContentPage page = ContentPage.builder()
                .pageId(pageId)
                .locale(locale)
                .status(ContentPageStatus.PUBLISHED)
                .contentJson(content)
                .publishedAt(LocalDateTime.now())
                .updatedBy(admin)
                .build();
        ContentPage saved = contentPageRepository.save(page);
        saveRevision(saved, admin, "Auto-provisioned from seed");
        return toResponse(saved);
    }

    private JsonNode loadSeedContent(String pageId, String locale) {
        try {
            PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
            Resource resource = resolver.getResource("classpath:content-seed/" + locale + "/" + pageId + ".json");
            if (resource.exists()) {
                return objectMapper.readTree(resource.getInputStream());
            }
        } catch (IOException ignored) {
            // fall through to minimal stub
        }
        var root = objectMapper.createObjectNode();
        root.put("type", "legal");
        root.putObject("meta").put("title", pageId).put("description", "");
        root.putObject("hero").put("title", pageId);
        root.putArray("sections");
        return root;
    }

    @Transactional
    public int seedFromClasspathIfEmpty() throws IOException {
        if (contentPageRepository.countAllPages() > 0) {
            // Still fill any missing page×locale combinations
            return ensureAllPages(null);
        }
        PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
        Resource[] resources = resolver.getResources("classpath:content-seed/*/*.json");
        int seeded = 0;
        for (Resource resource : resources) {
            String filename = Objects.requireNonNull(resource.getFilename());
            String pageId = filename.replace(".json", "");
            String uri = Objects.requireNonNull(resource.getURI()).toString();
            String locale = localeFromSeedUri(uri);
            if (locale == null || !VALID_PAGE_IDS.contains(pageId)) {
                continue;
            }
            if (contentPageRepository.findByPageIdAndLocale(pageId, locale).isPresent()) {
                continue;
            }
            JsonNode content = objectMapper.readTree(resource.getInputStream());
            ContentPage page = ContentPage.builder()
                    .pageId(pageId)
                    .locale(locale)
                    .status(ContentPageStatus.PUBLISHED)
                    .contentJson(content)
                    .publishedAt(LocalDateTime.now())
                    .build();
            contentPageRepository.save(page);
            seeded++;
        }
        return seeded;
    }

    /**
     * Overwrite all page×locale rows from classpath seed (published), then store seed fingerprint.
     */
    @Transactional
    public int resyncPublishedFromClasspath() throws IOException {
        String fingerprint = computeClasspathSeedFingerprint();
        int updated = writeAllSeedPagesFromClasspath();
        saveAppliedSeedHash(fingerprint);
        return updated;
    }

    /**
     * Safe startup sync: apply seed only when classpath content changed since last apply.
     * Repeated restarts with the same JAR/seed are no-ops — no env flip required.
     *
     * @return pages written, or 0 when fingerprint already matches
     */
    @Transactional
    public int syncPublishedFromClasspathIfSeedChanged() throws IOException {
        String fingerprint = computeClasspathSeedFingerprint();
        String applied = platformSettingRepository.findById(SEED_APPLIED_HASH_KEY)
                .map(PlatformSetting::getValue)
                .orElse("");
        if (!applied.isBlank() && applied.equals(fingerprint)) {
            return 0;
        }
        int updated = writeAllSeedPagesFromClasspath();
        saveAppliedSeedHash(fingerprint);
        return updated;
    }

    @Transactional(readOnly = true)
    public String getAppliedSeedHash() {
        return platformSettingRepository.findById(SEED_APPLIED_HASH_KEY)
                .map(PlatformSetting::getValue)
                .orElse("");
    }

    @Transactional(readOnly = true)
    public String computeClasspathSeedFingerprint() throws IOException {
        PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
        Resource[] resources = resolver.getResources("classpath:content-seed/*/*.json");
        SortedMap<String, byte[]> payloads = new TreeMap<>();
        for (Resource resource : resources) {
            String filename = Objects.requireNonNull(resource.getFilename());
            String pageId = filename.replace(".json", "");
            String uri = Objects.requireNonNull(resource.getURI()).toString();
            String locale = localeFromSeedUri(uri);
            if (locale == null || !VALID_PAGE_IDS.contains(pageId)) {
                continue;
            }
            payloads.put(locale + "/" + pageId, resource.getInputStream().readAllBytes());
        }
        try {
            java.security.MessageDigest digest = java.security.MessageDigest.getInstance("SHA-256");
            for (Map.Entry<String, byte[]> e : payloads.entrySet()) {
                digest.update(e.getKey().getBytes(java.nio.charset.StandardCharsets.UTF_8));
                digest.update((byte) 0);
                digest.update(e.getValue());
                digest.update((byte) 0);
            }
            return java.util.HexFormat.of().formatHex(digest.digest());
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    private int writeAllSeedPagesFromClasspath() throws IOException {
        PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
        Resource[] resources = resolver.getResources("classpath:content-seed/*/*.json");
        int updated = 0;
        Set<String> touchedPages = new HashSet<>();
        for (Resource resource : resources) {
            String filename = Objects.requireNonNull(resource.getFilename());
            String pageId = filename.replace(".json", "");
            String uri = Objects.requireNonNull(resource.getURI()).toString();
            String locale = localeFromSeedUri(uri);
            if (locale == null || !VALID_PAGE_IDS.contains(pageId)) {
                continue;
            }
            JsonNode content = objectMapper.readTree(resource.getInputStream());
            Optional<ContentPage> existing = contentPageRepository.findByPageIdAndLocale(pageId, locale);
            if (existing.isPresent()) {
                ContentPage page = existing.get();
                page.setContentJson(content);
                page.setStatus(ContentPageStatus.PUBLISHED);
                if (page.getPublishedAt() == null) {
                    page.setPublishedAt(LocalDateTime.now());
                }
                contentPageRepository.save(page);
            } else {
                contentPageRepository.save(ContentPage.builder()
                        .pageId(pageId)
                        .locale(locale)
                        .status(ContentPageStatus.PUBLISHED)
                        .contentJson(content)
                        .publishedAt(LocalDateTime.now())
                        .build());
            }
            touchedPages.add(pageId);
            updated++;
        }
        for (String pageId : touchedPages) {
            frontendRevalidateService.revalidatePage(pageId);
        }
        return updated;
    }

    private void saveAppliedSeedHash(String fingerprint) {
        PlatformSetting setting = platformSettingRepository.findById(SEED_APPLIED_HASH_KEY)
                .orElseGet(() -> PlatformSetting.builder()
                        .key(SEED_APPLIED_HASH_KEY)
                        .description("SHA-256 of classpath content-seed last applied to CMS")
                        .build());
        setting.setValue(fingerprint);
        platformSettingRepository.save(setting);
    }

    private static String localeFromSeedUri(String uri) {
        if (uri.contains("/content-seed/az/")) return "az";
        if (uri.contains("/content-seed/en/")) return "en";
        if (uri.contains("/content-seed/ru/")) return "ru";
        return null;
    }

    private void saveRevision(ContentPage page, User admin, String note) {
        ContentPageRevision revision = ContentPageRevision.builder()
                .contentPage(page)
                .contentJson(page.getContentJson())
                .revisionNote(note)
                .createdBy(admin)
                .build();
        revisionRepository.save(revision);
    }

    private ContentPageResponse toResponse(ContentPage page) {
        ContentPageResponse base = ContentPageResponse.from(page);
        return ContentPageResponse.builder()
                .id(base.id())
                .pageId(base.pageId())
                .locale(base.locale())
                .status(base.status())
                .content(ContentBrandCopy.rebrand(base.content(), objectMapper))
                .createdAt(base.createdAt())
                .updatedAt(base.updatedAt())
                .publishedAt(base.publishedAt())
                .updatedById(base.updatedById())
                .updatedByEmail(base.updatedByEmail())
                .build();
    }

    private void validatePageId(String pageId) {
        if (!VALID_PAGE_IDS.contains(pageId)) {
            throw ApiErrors.badRequest(ErrorCode.CONTENT_PAGE_INVALID);
        }
    }

    private void validateLocale(String locale) {
        if (!VALID_LOCALES.contains(locale)) {
            throw ApiErrors.badRequest(ErrorCode.CONTENT_LOCALE_INVALID);
        }
    }

    private void validateContentJson(JsonNode content) {
        if (content == null || content.isNull() || !content.isObject()) {
            throw ApiErrors.badRequest(ErrorCode.CONTENT_INVALID_JSON);
        }
        if (!content.hasNonNull("type") || !content.has("meta") || !content.has("hero")) {
            throw ApiErrors.badRequest(ErrorCode.CONTENT_INVALID_JSON);
        }
    }
}
