package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ClientIp;
import com.cars.common.ErrorCode;
import com.cars.media.dto.ConfirmUploadRequest;
import com.cars.media.dto.DiscardUploadRequest;
import com.cars.media.dto.ImportUrlRequest;
import com.cars.media.dto.MediaDraftResponse;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import com.cars.user.User;

@RestController
@RequestMapping("/api/media")
@RequiredArgsConstructor
public class MediaPresignController {

    private final MediaService mediaService;

    /**
     * Mints an anonymous upload draft for a guest filling out create-listing before the
     * publish-time OTP step — rate-limited by IP since there is no user yet. Media picked
     * before login and after login go through the identical presign/confirm flow from here
     * on, scoped to this draftId instead of a userId.
     */
    @PostMapping("/draft")
    public ResponseEntity<MediaDraftResponse> createDraft(HttpServletRequest httpRequest) {
        String draftId = mediaService.mintDraft(ClientIp.from(httpRequest));
        return ResponseEntity.ok(MediaDraftResponse.builder().draftId(draftId).build());
    }

    @PostMapping("/presign")
    public ResponseEntity<PresignResponse> presign(
            @Valid @RequestBody PresignRequest request,
            @AuthenticationPrincipal User user,
            HttpServletRequest httpRequest
    ) {
        if (user != null) {
            return ResponseEntity.ok(mediaService.createPresignedUpload(user.getId(), request));
        }
        String draftId = requireDraftId(request.getDraftId());
        return ResponseEntity.ok(
                mediaService.createPresignedDraftUpload(draftId, ClientIp.from(httpRequest), request));
    }

    /**
     * After client PUT to S3/local — verify ownership, size, and magic bytes.
     * Rejects spoofed Content-Type uploads before they are attached to a listing.
     */
    @PostMapping("/confirm")
    public ResponseEntity<PresignResponse> confirm(
            @Valid @RequestBody ConfirmUploadRequest request,
            @AuthenticationPrincipal User user
    ) {
        if (user != null) {
            return ResponseEntity.ok(mediaService.confirmUpload(user.getId(), request.getPublicUrl(), request.getMediaType(),
                    request.getTrimStartSeconds(), request.getTrimEndSeconds()));
        }
        String draftId = requireDraftId(request.getDraftId());
        return ResponseEntity.ok(mediaService.confirmDraftUpload(draftId, request.getPublicUrl(), request.getMediaType(),
                request.getTrimStartSeconds(), request.getTrimEndSeconds()));
    }

    /**
     * A listing photo sent as the raw request body (no multipart, nothing resized in the browser):
     * the server stores, validates and normalises it in this one call and answers with the stored
     * copy — the create-listing preview shows that, not the local file. A guest passes draftId.
     * Body over 10 MB is refused by its Content-Length before any byte is read.
     */
    @PostMapping("/photos")
    public ResponseEntity<PresignResponse> uploadPhoto(
            @RequestParam(required = false) String draftId,
            @AuthenticationPrincipal User user,
            HttpServletRequest httpRequest
    ) throws IOException {
        if (user != null) {
            return ResponseEntity.ok(mediaService.uploadListingPhoto(
                    user.getId(), null, null, httpRequest.getInputStream(), httpRequest.getContentLengthLong()));
        }
        String draft = requireDraftUuid(draftId);
        return ResponseEntity.ok(mediaService.uploadListingPhoto(
                null, draft, ClientIp.from(httpRequest), httpRequest.getInputStream(), httpRequest.getContentLengthLong()));
    }

    /**
     * A photo the user removed from the form before publishing: deleted at once (not left for the
     * nightly sweep). Only the caller's own upload that is not on a listing — an attached photo
     * removed while editing stays until the listing is saved (then the sweep takes it).
     */
    @PostMapping("/discard")
    public ResponseEntity<Void> discard(
            @Valid @RequestBody DiscardUploadRequest request,
            @AuthenticationPrincipal User user
    ) {
        if (user != null) {
            mediaService.discardPendingUpload(user.getId(), request.getPublicUrl());
        } else {
            mediaService.discardPendingDraftUpload(requireDraftUuid(request.getDraftId()), request.getPublicUrl());
        }
        return ResponseEntity.noContent().build();
    }

    private static String requireDraftId(String draftId) {
        if (!StringUtils.hasText(draftId)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_DRAFT_REQUIRED);
        }
        return draftId.trim();
    }

    /** The draft id becomes part of a storage key here — only a real UUID is accepted. */
    private static String requireDraftUuid(String draftId) {
        String draft = requireDraftId(draftId);
        try {
            return UUID.fromString(draft).toString();
        } catch (IllegalArgumentException e) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_DRAFT_REQUIRED);
        }
    }

    /** Fetch remote image bytes and store in our storage (never save the source URL). */
    @PostMapping("/import-url")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<PresignResponse> importUrl(
            @Valid @RequestBody ImportUrlRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(mediaService.importFromUrl(user.getId(), request.getUrl(), request.getMediaType()));
    }
}
