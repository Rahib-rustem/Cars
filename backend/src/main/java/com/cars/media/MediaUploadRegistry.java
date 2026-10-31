package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/**
 * The server's own record of every uploaded object — who owns it and how far it got
 * (MEDIA-SEC-001…007, 2026-10-25). Before, an upload was known only by its URL: whoever held a
 * guest photo's URL (the draft id is inside it) could presign the same key again or "confirm" it
 * as a video so validation failed and the live photo was deleted; an owner could re-presign a
 * moderated, watermarked photo's key; a listing could attach any URL of the right shape —
 * someone else's, or one that never passed /media/confirm — and deleting it deleted those files.
 *
 * <p>Rules: presign registers PENDING; only a PENDING key can be PUT or confirmed, and only by its
 * owner (user or draft); confirm moves it to CONFIRMED; a listing may attach only CONFIRMED uploads
 * of its own owner (a guest's draft upload is claimed by the account that publishes it), which
 * become ATTACHED — never presigned, confirmed or deleted through the upload endpoints again.
 */
@Service
@RequiredArgsConstructor
public class MediaUploadRegistry {

    private final MediaUploadRepository repository;

    /** True when nobody has used this key yet. */
    @Transactional(readOnly = true)
    public boolean isUnused(String key) {
        return repository.findByStorageKey(key).isEmpty();
    }

    /**
     * Presign: a new key becomes PENDING for its owner. A retry of the owner's own still-PENDING
     * upload is allowed (the PUT may have failed); a key in any other state, or someone else's,
     * is never handed out again.
     */
    @Transactional
    public void registerPending(String key, Long ownerUserId, String draftId, String mediaType) {
        Optional<MediaUpload> existing = repository.findByStorageKeyForUpdate(key);
        if (existing.isPresent()) {
            MediaUpload row = existing.get();
            if (row.getStatus() == MediaUpload.Status.PENDING && sameOwner(row, ownerUserId, draftId)) {
                return;
            }
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
        repository.save(MediaUpload.builder()
                .storageKey(key)
                .ownerUserId(ownerUserId)
                .draftId(ownerUserId == null ? draftId : null)
                .mediaType(normalizeType(mediaType))
                .status(MediaUpload.Status.PENDING)
                .build());
    }

    @Transactional(readOnly = true)
    public boolean isPending(String key) {
        return repository.findByStorageKey(key).map(r -> r.getStatus() == MediaUpload.Status.PENDING).orElse(false);
    }

    /** The local (dev/e2e) PUT endpoint may write only a key presigned and still PENDING. */
    @Transactional(readOnly = true)
    public void requirePendingForUpload(String key) {
        MediaUpload row = repository.findByStorageKey(key)
                .orElseThrow(() -> ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED));
        if (row.getStatus() != MediaUpload.Status.PENDING) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
    }

    /**
     * Confirm, before anything is read or deleted: the caller must own the upload. PENDING →
     * validate; CONFIRMED → already done (idempotent, nothing is validated or deleted again);
     * ATTACHED → refused, the object is on a listing.
     */
    @Transactional(readOnly = true)
    public MediaUpload requireConfirmable(String key, Long ownerUserId, String draftId) {
        // never presigned (the path's owner prefix was already checked by the caller): nothing to confirm
        MediaUpload row = repository.findByStorageKey(key)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.MEDIA_NOT_FOUND));
        if (!sameOwner(row, ownerUserId, draftId) || row.getStatus() == MediaUpload.Status.ATTACHED) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
        return row;
    }

    @Transactional
    public void markConfirmed(String key, String mediaType, Integer width, Integer height) {
        repository.findByStorageKeyForUpdate(key).ifPresent(row -> {
            if (row.getStatus() == MediaUpload.Status.PENDING) {
                row.setStatus(MediaUpload.Status.CONFIRMED);
                row.setMediaType(normalizeType(mediaType));
                row.setWidth(width);
                row.setHeight(height);
                row.setConfirmedAt(LocalDateTime.now());
            }
        });
    }

    /**
     * A CONFIRMED upload now validated and stored as another kind (a cover an app uploaded as IMAGE,
     * re-confirmed as COVER when the salon is saved) — the row records the kind it now is.
     */
    @Transactional
    public void reconfirmAs(String key, String mediaType, Integer width, Integer height) {
        repository.findByStorageKeyForUpdate(key).ifPresent(row -> {
            if (row.getStatus() == MediaUpload.Status.CONFIRMED) {
                row.setMediaType(normalizeType(mediaType));
                row.setWidth(width);
                row.setHeight(height);
            }
        });
    }

    /** A refused or abandoned upload: the row goes with the object (never an ATTACHED one). */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void forget(String key) {
        repository.findByStorageKeyForUpdate(key).ifPresent(row -> {
            if (row.getStatus() != MediaUpload.Status.ATTACHED) {
                repository.delete(row);
            }
        });
    }

    /**
     * The orphan sweep deleted this object — nothing in the database references it any more (also an
     * ATTACHED photo dropped from an edited listing), so its row goes too, whatever its status.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void forgetSwept(String key) {
        repository.findByStorageKeyForUpdate(key).ifPresent(repository::delete);
    }

    /** Import-from-URL writes and validates the object itself — registered as CONFIRMED. */
    @Transactional
    public void registerConfirmed(String key, Long ownerUserId, String mediaType, Integer width, Integer height) {
        repository.save(MediaUpload.builder()
                .storageKey(key)
                .ownerUserId(ownerUserId)
                .mediaType(normalizeType(mediaType))
                .status(MediaUpload.Status.CONFIRMED)
                .width(width)
                .height(height)
                .confirmedAt(LocalDateTime.now())
                .build());
    }

    /**
     * A listing attaches an upload: it must have passed confirm and belong to the listing's owner
     * or to the signed-in user saving the listing (an admin) — or be a guest's draft upload, which
     * the publishing account claims. Already on this same
     * listing (an edit re-sending its photos) is fine; on another listing is refused.
     */
    @Transactional
    public void claimForListing(String key, Long carOwnerId, Long actingUserId, Long carId) {
        MediaUpload row = repository.findByStorageKeyForUpdate(key)
                .orElseThrow(() -> ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED));
        if (row.getStatus() == MediaUpload.Status.ATTACHED) {
            if (Objects.equals(row.getCarId(), carId)) {
                return;
            }
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
        // the listing owner's upload, or the signed-in user's who is saving it (an admin creating
        // or editing a listing for someone uploads the photos under their own account)
        boolean ownUpload = row.getOwnerUserId() != null
                && (row.getOwnerUserId().equals(carOwnerId) || row.getOwnerUserId().equals(actingUserId));
        boolean guestDraft = row.getOwnerUserId() == null && row.getDraftId() != null;
        if (row.getStatus() != MediaUpload.Status.CONFIRMED || !(ownUpload || guestDraft)) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
        row.setStatus(MediaUpload.Status.ATTACHED);
        row.setOwnerUserId(carOwnerId != null ? carOwnerId : actingUserId);
        row.setCarId(carId);
        row.setAttachedAt(LocalDateTime.now());
    }

    /** Deleting a listing deletes only files that are this listing's own. */
    @Transactional(readOnly = true)
    public boolean belongsToListing(String key, Long carOwnerId, Long carId) {
        Optional<MediaUpload> row = repository.findByStorageKey(key);
        if (row.isPresent()) {
            return Objects.equals(row.get().getCarId(), carId);
        }
        // attached before the registry existed (V110): only the owner's own prefix or the legacy
        // per-car folder — never another user's files or a draft folder
        return (carOwnerId != null && key.startsWith(carOwnerId + "/")) || key.startsWith("cars/" + carId + "/");
    }

    /**
     * Logo / cover / documents on a business application or salon profile: a confirmed upload of
     * this user of one of the given kinds (MEDIA-SEC-006/007).
     */
    @Transactional(readOnly = true)
    public void requireOwnConfirmed(String key, Long ownerUserId, Set<String> mediaTypes) {
        MediaUpload row = repository.findByStorageKey(key)
                .orElseThrow(() -> ApiErrors.badRequest(ErrorCode.MEDIA_NOT_AUTHORIZED));
        if (!Objects.equals(row.getOwnerUserId(), ownerUserId)
                || row.getStatus() == MediaUpload.Status.PENDING
                || !mediaTypes.contains(row.getMediaType())) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_NOT_AUTHORIZED);
        }
    }

    private static boolean sameOwner(MediaUpload row, Long ownerUserId, String draftId) {
        if (ownerUserId != null) {
            return ownerUserId.equals(row.getOwnerUserId());
        }
        return row.getOwnerUserId() == null && draftId != null && draftId.equals(row.getDraftId());
    }

    private static String normalizeType(String mediaType) {
        return mediaType == null ? "IMAGE" : mediaType.trim().toUpperCase();
    }
}
