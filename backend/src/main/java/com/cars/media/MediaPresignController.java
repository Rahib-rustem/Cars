package com.cars.media;

import com.cars.media.dto.ConfirmUploadRequest;
import com.cars.media.dto.ImportUrlRequest;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import com.cars.user.User;

@RestController
@RequestMapping("/api/media")
@RequiredArgsConstructor
public class MediaPresignController {

    private final MediaService mediaService;

    @PostMapping("/presign")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<PresignResponse> presign(
            @Valid @RequestBody PresignRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(mediaService.createPresignedUpload(user.getId(), request));
    }

    /**
     * After client PUT to S3/local — verify ownership, size, and magic bytes.
     * Rejects spoofed Content-Type uploads before they are attached to a listing.
     */
    @PostMapping("/confirm")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<PresignResponse> confirm(
            @Valid @RequestBody ConfirmUploadRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(mediaService.confirmUpload(user.getId(), request.getPublicUrl(), request.getMediaType()));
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
