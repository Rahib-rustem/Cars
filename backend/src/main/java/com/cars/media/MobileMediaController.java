package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.config.MobileOpenApiConfig;
import com.cars.media.dto.ConfirmUploadRequest;
import com.cars.media.dto.DiscardUploadRequest;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mobile/v1/media")
@RequiredArgsConstructor
@Tag(name = "Mobile media", description = "Authenticated presign, direct PUT, and confirmation contract")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileMediaController {

    private final MediaService mediaService;

    @PostMapping("/presign")
    public ResponseEntity<PresignResponse> presign(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody PresignRequest request
    ) {
        return ResponseEntity.ok(mediaService.createPresignedUpload(requireUser(user).getId(), request));
    }

    @PostMapping("/confirm")
    public ResponseEntity<PresignResponse> confirm(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ConfirmUploadRequest request
    ) {
        return ResponseEntity.ok(mediaService.confirmUpload(
                requireUser(user).getId(), request.getPublicUrl(), request.getMediaType()));
    }

    @PostMapping("/discard")
    public ResponseEntity<Void> discard(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody DiscardUploadRequest request
    ) {
        mediaService.discardPendingUpload(requireUser(user).getId(), request.getPublicUrl());
        return ResponseEntity.noContent().build();
    }

    private static User requireUser(User user) {
        if (user == null) throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        return user;
    }
}
