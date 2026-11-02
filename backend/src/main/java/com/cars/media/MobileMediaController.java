package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ClientIp;
import com.cars.common.ErrorCode;
import com.cars.config.MobileOpenApiConfig;
import com.cars.media.dto.ConfirmUploadRequest;
import com.cars.media.dto.DiscardUploadRequest;
import com.cars.media.dto.MediaDraftResponse;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Same real upload (presign -> direct S3 PUT -> confirm) for a not-yet-signed-in mobile user as
 * for a signed-in one — the only difference is what scopes the storage key: {@code {userId}/...}
 * once a Bearer token is present, {@code draft-{uuid}/...} before it (minted via /draft, IP
 * rate-limited). See the web equivalent, MediaPresignController, for the parity this mirrors.
 */
@RestController
@RequestMapping("/api/mobile/v1/media")
@RequiredArgsConstructor
@Tag(name = "Mobile media", description = "Presign, direct PUT, and confirmation contract — draftId-scoped before login, userId-scoped after")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileMediaController {

    private final MediaService mediaService;

    /** Mints an anonymous upload draft for a not-yet-signed-in mobile user — rate-limited by IP
     * since there is no user yet. */
    @PostMapping("/draft")
    public ResponseEntity<MediaDraftResponse> createDraft(HttpServletRequest httpRequest) {
        String draftId = mediaService.mintDraft(ClientIp.from(httpRequest));
        return ResponseEntity.ok(MediaDraftResponse.builder().draftId(draftId).build());
    }

    @PostMapping("/presign")
    public ResponseEntity<PresignResponse> presign(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody PresignRequest request,
            HttpServletRequest httpRequest
    ) {
        if (user != null) {
            return ResponseEntity.ok(mediaService.createPresignedUpload(user.getId(), request));
        }
        String draftId = requireDraftId(request.getDraftId());
        return ResponseEntity.ok(
                mediaService.createPresignedDraftUpload(draftId, ClientIp.from(httpRequest), request));
    }

    @PostMapping("/confirm")
    public ResponseEntity<PresignResponse> confirm(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ConfirmUploadRequest request
    ) {
        if (user != null) {
            return ResponseEntity.ok(mediaService.confirmUpload(user.getId(), request.getPublicUrl(),
                    request.getMediaType(), request.getTrimStartSeconds(), request.getTrimEndSeconds()));
        }
        String draftId = requireDraftId(request.getDraftId());
        return ResponseEntity.ok(mediaService.confirmDraftUpload(draftId, request.getPublicUrl(),
                request.getMediaType(), request.getTrimStartSeconds(), request.getTrimEndSeconds()));
    }

    /** A listing photo as the raw request body — stored, validated and normalised in one call
     * (same as web POST /api/media/photos). Over 10 MB is refused by its Content-Length. A guest
     * passes draftId (before 2026-11-02 a guest could not upload from the app at all). */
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

    @PostMapping("/discard")
    public ResponseEntity<Void> discard(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody DiscardUploadRequest request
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
}
