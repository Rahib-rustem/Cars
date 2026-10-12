package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ClientIp;
import com.cars.common.ErrorCode;
import com.cars.media.dto.ConfirmUploadRequest;
import com.cars.media.dto.ImportUrlRequest;
import com.cars.media.dto.MediaDraftResponse;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import jakarta.servlet.http.HttpServletRequest;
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

    private static String requireDraftId(String draftId) {
        if (!StringUtils.hasText(draftId)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_DRAFT_REQUIRED);
        }
        return draftId.trim();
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
