package com.cars.media;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The upload registry's rules on their own (MEDIA-SEC-001…007): who may presign, upload, confirm,
 * attach and delete what. The HTTP-level attacks are in MediaHttpIntegrationTest.
 */
@SpringBootTest
class MediaUploadRegistryTest {

    @Autowired private MediaUploadRegistry registry;
    @Autowired private MediaUploadRepository repository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<String> keys = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        keys.forEach(k -> jdbcTemplate.update("DELETE FROM media_uploads WHERE storage_key = ?", k));
    }

    private String key(Object owner) {
        String k = owner + "/photos/" + UUID.randomUUID() + ".jpg";
        keys.add(k);
        return k;
    }

    private String confirmed(long owner) {
        String k = key(owner);
        registry.registerPending(k, owner, null, "IMAGE");
        registry.markConfirmed(k, "IMAGE", 1024, 768);
        return k;
    }

    private static ErrorCode code(Runnable r) {
        return assertThrows(ApiException.class, r::run).getErrorCode();
    }

    @Test
    void presign_retryOfOwnPendingIsAllowed_anythingElseIsNeverHandedOutAgain() {
        String k = key(1);
        registry.registerPending(k, 1L, null, "IMAGE");
        assertDoesNotThrow(() -> registry.registerPending(k, 1L, null, "IMAGE")); // a retry
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.registerPending(k, 2L, null, "IMAGE")));
        registry.markConfirmed(k, "IMAGE", 1, 1);
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.registerPending(k, 1L, null, "IMAGE")));
    }

    @Test
    void upload_onlyAPresignedPendingKey() {
        String k = key(1);
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requirePendingForUpload(k)));
        registry.registerPending(k, 1L, null, "IMAGE");
        assertDoesNotThrow(() -> registry.requirePendingForUpload(k));
        registry.markConfirmed(k, "IMAGE", 1, 1);
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requirePendingForUpload(k)));
    }

    @Test
    void confirm_ownerOnly_neverAnAttachedUpload_neverOneThatWasNeverPresigned() {
        String never = key(1);
        assertEquals(ErrorCode.MEDIA_NOT_FOUND, code(() -> registry.requireConfirmable(never, 1L, null)));
        String k = confirmed(1);
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requireConfirmable(k, 2L, null)));
        assertEquals(MediaUpload.Status.CONFIRMED, registry.requireConfirmable(k, 1L, null).getStatus());
        registry.claimForListing(k, 1L, null, 99L);
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requireConfirmable(k, 1L, null)));
    }

    @Test
    void draft_confirmByItsDraftOnly_thenClaimedByThePublishingAccount() {
        String draft = UUID.randomUUID().toString();
        String k = key("draft-" + draft);
        registry.registerPending(k, null, draft, "IMAGE");
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requireConfirmable(k, null, UUID.randomUUID().toString())));
        registry.markConfirmed(k, "IMAGE", 1, 1);
        registry.claimForListing(k, 7L, 7L, 70L);
        MediaUpload row = repository.findByStorageKey(k).orElseThrow();
        assertEquals(7L, row.getOwnerUserId());
        assertEquals(70L, row.getCarId());
        // the draft id in the photo URL no longer opens anything
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requireConfirmable(k, null, draft)));
    }

    @Test
    void attach_ownerOrActingUserOnly_confirmedOnly_oneListingOnly() {
        String mine = confirmed(1);
        String someoneElses = confirmed(2);
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.claimForListing(someoneElses, 1L, 1L, 10L)));

        String pending = key(1);
        registry.registerPending(pending, 1L, null, "IMAGE");
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.claimForListing(pending, 1L, 1L, 10L)));

        registry.claimForListing(mine, 1L, 1L, 10L);
        assertDoesNotThrow(() -> registry.claimForListing(mine, 1L, 1L, 10L)); // same listing, re-saved
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.claimForListing(mine, 1L, 1L, 11L)));

        // an admin (acting user 9) creating a listing for user 1 attaches the photos they uploaded
        String adminUpload = confirmed(9);
        registry.claimForListing(adminUpload, 1L, 9L, 12L);
        assertEquals(1L, repository.findByStorageKey(adminUpload).orElseThrow().getOwnerUserId());
    }

    @Test
    void delete_onlyTheListingsOwnFiles() {
        String k = confirmed(1);
        registry.claimForListing(k, 1L, 1L, 20L);
        assertTrue(registry.belongsToListing(k, 1L, 20L));
        assertFalse(registry.belongsToListing(k, 1L, 21L), "attached to another listing");
        String other = confirmed(2);
        assertFalse(registry.belongsToListing(other, 1L, 20L), "another user's upload");
        // attached before the registry existed: the owner's prefix or the per-car folder only
        assertTrue(registry.belongsToListing("1/photos/legacy.jpg", 1L, 20L));
        assertTrue(registry.belongsToListing("cars/20/legacy.jpg", 1L, 20L));
        assertFalse(registry.belongsToListing("2/photos/legacy.jpg", 1L, 20L));
        assertFalse(registry.belongsToListing("draft-" + UUID.randomUUID() + "/photos/x.jpg", 1L, 20L));
    }

    @Test
    void logoAndDocuments_ownConfirmedUploadOfTheRightKind() {
        String logo = key(1);
        registry.registerPending(logo, 1L, null, "LOGO");
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requireOwnConfirmed(logo, 1L, Set.of("LOGO"))));
        registry.markConfirmed(logo, "LOGO", 300, 300);
        assertDoesNotThrow(() -> registry.requireOwnConfirmed(logo, 1L, Set.of("LOGO")));
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requireOwnConfirmed(logo, 2L, Set.of("LOGO"))));
        assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, code(() -> registry.requireOwnConfirmed(logo, 1L, Set.of("DOCUMENT"))));
    }

    @Test
    void aRefusedUploadIsForgotten_anAttachedOneNever() {
        String refused = key(1);
        registry.registerPending(refused, 1L, null, "IMAGE");
        registry.forget(refused);
        assertTrue(registry.isUnused(refused));
        String live = confirmed(1);
        registry.claimForListing(live, 1L, 1L, 30L);
        registry.forget(live);
        assertFalse(registry.isUnused(live));
    }
}
