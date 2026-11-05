package com.cars.media;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.springframework.stereotype.Component;

/**
 * Checks whether a presign-flow storage key is referenced anywhere in the database, before
 * OrphanedMediaCleanupJob is allowed to delete it. Missing even one of the places a URL can be
 * persisted would make that job delete a file that's still genuinely in use -- car listing
 * photos/videos, a dealer's published OR pending-draft logo/cover, a business application's
 * logo/cover/documents, a verification request's documents, a brand authorization's documents --
 * so this check is deliberately exhaustive (every entity in the codebase with a presign-flow URL
 * field, confirmed by grepping every {@code @Entity} for url/photo/logo/cover/document fields)
 * and kept in exactly one place rather than scattered across repositories.
 *
 * Matches by URL SUBSTRING, not exact string equality or a suffix-only match: the same stored
 * object can legitimately appear under different full URLs across the app's history if
 * {@code cdnBaseUrl} or the S3 bucket/region is ever reconfigured
 * (MediaService.publicUrlForKey/isOurStorageUrl already have to special-case this for the same
 * reason) -- rows saved before such a change still carry the old prefix. A suffix-only match
 * additionally fails for every jsonb/TEXT column here on its own: Hibernate serializes a jsonb
 * list with a trailing "]", and DealerBrandAuthorization.documents joins several URLs with
 * "\n", so the matched URL is almost never the literal last character of the column -- only a
 * genuine substring match finds it reliably everywhere (confirmed by a real test failure during
 * development: 8 of 15 reference tests failed under a suffix-only pattern before this fix).
 */
@Component
class MediaReferenceChecker {

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Every table that can hold a presign-flow URL. `cover_photo_urls`/`documents`/
     * `pending_profile` are jsonb columns -- no JPQL "MEMBER OF" support for a jsonb list, so
     * this casts to text and does a substring match, which is a safe (if slightly imprecise)
     * superset: a stray '_' in a key is a single-char LIKE wildcard, but that only ever makes
     * the match MORE permissive, never less -- it can make this report "referenced" when the
     * exact string doesn't literally appear, never the reverse, so it can only ever cause this
     * job to skip something it technically could have deleted, never delete something it
     * shouldn't. Precision beyond that isn't needed for a safety check.
     */
    private static final String SQL = """
            SELECT EXISTS (
                SELECT 1 FROM car_media WHERE url LIKE :pattern
                UNION ALL
                SELECT 1 FROM dealers
                    WHERE logo_url LIKE :pattern
                       OR cover_photo_url LIKE :pattern
                       OR cover_photo_urls::text LIKE :pattern
                       OR pending_profile::text LIKE :pattern
                UNION ALL
                SELECT 1 FROM business_applications
                    WHERE logo_url LIKE :pattern
                       OR cover_photo_urls::text LIKE :pattern
                       OR documents::text LIKE :pattern
                UNION ALL
                SELECT 1 FROM dealer_verification_requests WHERE documents::text LIKE :pattern
                UNION ALL
                SELECT 1 FROM dealer_brand_authorizations WHERE documents LIKE :pattern
            )
            """;

    /** @param storageKey e.g. "424242/photos/abc123.jpg" -- no scheme/host, no "uploads/" prefix. */
    boolean isReferenced(String storageKey) {
        Query query = entityManager.createNativeQuery(SQL);
        query.setParameter("pattern", "%" + storageKey + "%");
        return Boolean.TRUE.equals(query.getSingleResult());
    }
}
