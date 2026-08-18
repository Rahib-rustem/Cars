package com.cars.content;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.content.dto.ContentPageResponse;
import com.cars.content.dto.ContentPageRevisionResponse;
import com.cars.content.dto.SaveContentPageRequest;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Full coverage for {@link ContentPageService}'s draft/publish state machine against a live
 * database — previously zero automated backend tests existed for this module (docs/MASTER.md
 * TODO-16). Every valid pageId×locale combo is pre-seeded as PUBLISHED at startup
 * (ContentSeedRunner), so tests run inside a class-level rolled-back transaction rather than
 * inventing fake page ids — {@code validatePageId} only accepts the fixed real-page whitelist.
 */
@SpringBootTest
@Transactional
class ContentPageServiceIntegrationTest {

    private static final String PAGE_ID = "cookies";
    private static final String LOCALE = "en";

    @Autowired private ContentPageService contentPageService;
    @Autowired private ContentPageRepository contentPageRepository;
    @Autowired private ContentPageRevisionRepository revisionRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ObjectMapper objectMapper;

    private User admin;

    @BeforeEach
    void setUp() {
        admin = userRepository.save(User.builder()
                .email("content-admin-" + System.nanoTime() + "@example.com")
                .password("hash")
                .firstName("Content")
                .lastName("Admin")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.ADMIN)
                .build());
    }

    private JsonNode validContent(String marker) {
        var root = objectMapper.createObjectNode();
        root.put("type", "legal");
        root.putObject("meta").put("title", marker);
        root.putObject("hero").put("title", marker);
        return root;
    }

    private SaveContentPageRequest draftRequest(String marker) {
        return new SaveContentPageRequest(PAGE_ID, LOCALE, validContent(marker), "test edit: " + marker);
    }

    /** Deletes the seeded row so tests can exercise the "page doesn't exist yet" path — safe
     * only because the whole class runs inside a rolled-back transaction. */
    private void deleteSeededPage() {
        contentPageRepository.findByPageIdAndLocale(PAGE_ID, LOCALE)
                .ifPresent(contentPageRepository::delete);
    }

    // ─── saveDraft ──────────────────────────────────────────────────────────

    @Test
    void saveDraft_pageDoesNotExistYet_createsInDraftStatus() {
        deleteSeededPage();

        ContentPageResponse response = contentPageService.saveDraft(admin, draftRequest("v1"));

        assertEquals(ContentPageStatus.DRAFT, response.status());
        assertEquals(PAGE_ID, response.pageId());
        assertEquals(LOCALE, response.locale());
    }

    @Test
    void saveDraft_existingDraftPage_updatesContentKeepsDraftStatus() {
        deleteSeededPage();
        contentPageService.saveDraft(admin, draftRequest("v1"));

        ContentPageResponse response = contentPageService.saveDraft(admin, draftRequest("v2"));

        assertEquals(ContentPageStatus.DRAFT, response.status());
        assertEquals("v2", response.content().get("meta").get("title").asText());
    }

    /**
     * Documents real, possibly-surprising behavior: saveDraft only defaults a *brand-new* row to
     * DRAFT (when {@code page.getStatus() == null}). Editing an already-PUBLISHED page's content
     * does NOT revert it to DRAFT — the new content is live immediately, since getPublished()
     * reads the same row/status. There is no staging step for edits to a live page.
     */
    @Test
    void saveDraft_existingPublishedPage_updatesContentButStaysPublished() {
        // The seeded row is already PUBLISHED.
        ContentPageResponse before = contentPageService.getById(
                contentPageRepository.findByPageIdAndLocale(PAGE_ID, LOCALE).orElseThrow().getId());
        assertEquals(ContentPageStatus.PUBLISHED, before.status());

        ContentPageResponse response = contentPageService.saveDraft(admin, draftRequest("live-edit"));

        assertEquals(ContentPageStatus.PUBLISHED, response.status(),
                "editing content on a published page must not implicitly unpublish it");
        assertEquals("live-edit",
                contentPageService.getPublished(PAGE_ID, LOCALE).content().get("meta").get("title").asText(),
                "the edited content must be immediately visible via the public getPublished() read");
    }

    @Test
    void saveDraft_invalidPageId_throwsBadRequest() {
        SaveContentPageRequest request = new SaveContentPageRequest("not-a-real-page", LOCALE, validContent("x"), null);

        ApiException ex = assertThrows(ApiException.class, () -> contentPageService.saveDraft(admin, request));

        assertEquals(ErrorCode.CONTENT_PAGE_INVALID, ex.getErrorCode());
    }

    @Test
    void saveDraft_invalidLocale_throwsBadRequest() {
        SaveContentPageRequest request = new SaveContentPageRequest(PAGE_ID, "fr", validContent("x"), null);

        ApiException ex = assertThrows(ApiException.class, () -> contentPageService.saveDraft(admin, request));

        assertEquals(ErrorCode.CONTENT_LOCALE_INVALID, ex.getErrorCode());
    }

    @Test
    void saveDraft_contentMissingRequiredKeys_throwsInvalidJson() {
        JsonNode incomplete = objectMapper.createObjectNode().put("type", "legal");
        SaveContentPageRequest request = new SaveContentPageRequest(PAGE_ID, LOCALE, incomplete, null);

        ApiException ex = assertThrows(ApiException.class, () -> contentPageService.saveDraft(admin, request));

        assertEquals(ErrorCode.CONTENT_INVALID_JSON, ex.getErrorCode());
    }

    @Test
    void saveDraft_recordsARevisionWithTheGivenNote() {
        deleteSeededPage();
        ContentPageResponse page = contentPageService.saveDraft(admin, draftRequest("v1"));

        List<ContentPageRevisionResponse> revisions = contentPageService.listRevisions(page.id());

        assertEquals(1, revisions.size());
        assertEquals("test edit: v1", revisions.get(0).revisionNote());
    }

    // ─── publish / unpublish ────────────────────────────────────────────────

    @Test
    void publish_draftPage_transitionsToPublishedAndSetsPublishedAt() {
        deleteSeededPage();
        ContentPageResponse draft = contentPageService.saveDraft(admin, draftRequest("v1"));
        assertEquals(ContentPageStatus.DRAFT, draft.status());

        ContentPageResponse published = contentPageService.publish(admin, draft.id());

        assertEquals(ContentPageStatus.PUBLISHED, published.status());
        assertNotNull(published.publishedAt());
        assertEquals("v1", contentPageService.getPublished(PAGE_ID, LOCALE).content().get("meta").get("title").asText());
    }

    @Test
    void publish_nonExistentId_throwsNotFound() {
        ApiException ex = assertThrows(ApiException.class, () -> contentPageService.publish(admin, -1L));

        assertEquals(ErrorCode.CONTENT_PAGE_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void publish_pageWithIncompleteStoredJson_throwsInvalidJson() {
        // saveDraft always validates content, so the only way a row ends up with incomplete
        // JSON is writing it directly — defensive coverage for that stored-state edge case.
        ContentPage page = contentPageRepository.findByPageIdAndLocale(PAGE_ID, LOCALE).orElseThrow();
        page.setStatus(ContentPageStatus.DRAFT);
        page.setContentJson(objectMapper.createObjectNode().put("type", "legal"));
        contentPageRepository.save(page);

        ApiException ex = assertThrows(ApiException.class, () -> contentPageService.publish(admin, page.getId()));

        assertEquals(ErrorCode.CONTENT_INVALID_JSON, ex.getErrorCode());
    }

    @Test
    void unpublish_publishedPage_transitionsToDraft() {
        Long id = contentPageRepository.findByPageIdAndLocale(PAGE_ID, LOCALE).orElseThrow().getId();

        ContentPageResponse response = contentPageService.unpublish(admin, id);

        assertEquals(ContentPageStatus.DRAFT, response.status());
        assertThrows(ApiException.class, () -> contentPageService.getPublished(PAGE_ID, LOCALE),
                "an unpublished page must no longer be servable via the public read");
    }

    @Test
    void unpublish_nonExistentId_throwsNotFound() {
        ApiException ex = assertThrows(ApiException.class, () -> contentPageService.unpublish(admin, -1L));

        assertEquals(ErrorCode.CONTENT_PAGE_NOT_FOUND, ex.getErrorCode());
    }

    // ─── restoreRevision ────────────────────────────────────────────────────

    @Test
    void restoreRevision_validRevision_restoresOldContent() {
        deleteSeededPage();
        ContentPageResponse v1 = contentPageService.saveDraft(admin, draftRequest("v1"));
        Long firstRevisionId = contentPageService.listRevisions(v1.id()).get(0).id();
        contentPageService.saveDraft(admin, draftRequest("v2"));
        assertEquals("v2", contentPageService.getById(v1.id()).content().get("meta").get("title").asText());

        ContentPageResponse restored = contentPageService.restoreRevision(admin, v1.id(), firstRevisionId);

        assertEquals("v1", restored.content().get("meta").get("title").asText());
    }

    @Test
    void restoreRevision_nonExistentRevision_throwsNotFound() {
        Long pageId = contentPageRepository.findByPageIdAndLocale(PAGE_ID, LOCALE).orElseThrow().getId();

        ApiException ex = assertThrows(ApiException.class,
                () -> contentPageService.restoreRevision(admin, pageId, -1L));

        assertEquals(ErrorCode.CONTENT_REVISION_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void restoreRevision_revisionBelongsToDifferentPage_throwsMismatch() {
        deleteSeededPage();
        ContentPageResponse thisPage = contentPageService.saveDraft(admin, draftRequest("v1"));
        Long thisPageRevisionId = contentPageService.listRevisions(thisPage.id()).get(0).id();

        // "safety" is a different page in the same seeded whitelist.
        ContentPage otherPage = contentPageRepository.findByPageIdAndLocale("safety", LOCALE).orElseThrow();

        ApiException ex = assertThrows(ApiException.class,
                () -> contentPageService.restoreRevision(admin, otherPage.getId(), thisPageRevisionId));

        assertEquals(ErrorCode.CONTENT_REVISION_MISMATCH, ex.getErrorCode());
    }

    // ─── delete ─────────────────────────────────────────────────────────────

    @Test
    void delete_removesPageAndItsRevisions() {
        deleteSeededPage();
        ContentPageResponse page = contentPageService.saveDraft(admin, draftRequest("v1"));
        Long pageId = page.id();
        assertFalse(contentPageService.listRevisions(pageId).isEmpty());

        contentPageService.delete(admin, pageId);

        assertThrows(ApiException.class, () -> contentPageService.getById(pageId));
        assertTrue(revisionRepository.findTop20ByContentPageIdOrderByCreatedAtDesc(pageId).isEmpty());
    }

    @Test
    void delete_nonExistentId_throwsNotFound() {
        ApiException ex = assertThrows(ApiException.class, () -> contentPageService.delete(admin, -1L));

        assertEquals(ErrorCode.CONTENT_PAGE_NOT_FOUND, ex.getErrorCode());
    }

    // ─── ensurePage ─────────────────────────────────────────────────────────

    @Test
    void ensurePage_alreadyExists_returnsExistingRowWithoutDuplicating() {
        long before = contentPageRepository.findAllByOrderByPageIdAscLocaleAsc().size();

        ContentPageResponse response = contentPageService.ensurePage(admin, PAGE_ID, LOCALE);

        assertEquals(ContentPageStatus.PUBLISHED, response.status());
        assertEquals(before, contentPageRepository.findAllByOrderByPageIdAscLocaleAsc().size());
    }

    @Test
    void ensurePage_missing_createsFromSeedAsPublished() {
        deleteSeededPage();

        ContentPageResponse response = contentPageService.ensurePage(admin, PAGE_ID, LOCALE);

        assertEquals(ContentPageStatus.PUBLISHED, response.status());
        assertNotNull(response.content());
        assertTrue(contentPageRepository.findByPageIdAndLocale(PAGE_ID, LOCALE).isPresent());
    }

    @Test
    void ensurePage_invalidPageId_throwsBadRequest() {
        ApiException ex = assertThrows(ApiException.class,
                () -> contentPageService.ensurePage(admin, "not-a-real-page", LOCALE));

        assertEquals(ErrorCode.CONTENT_PAGE_INVALID, ex.getErrorCode());
    }

    // ─── sitemap ────────────────────────────────────────────────────────────

    @Test
    void sitemapEntries_excludesUnpublishedPages() {
        Long id = contentPageRepository.findByPageIdAndLocale(PAGE_ID, LOCALE).orElseThrow().getId();
        long publishedCountBefore = contentPageService.sitemapEntries().stream()
                .filter(e -> e.pageId().equals(PAGE_ID) && e.locale().equals(LOCALE))
                .count();
        assertEquals(1, publishedCountBefore);

        contentPageService.unpublish(admin, id);

        long publishedCountAfter = contentPageService.sitemapEntries().stream()
                .filter(e -> e.pageId().equals(PAGE_ID) && e.locale().equals(LOCALE))
                .count();
        assertEquals(0, publishedCountAfter);
    }
}
