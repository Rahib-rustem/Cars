package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/** Dev-only direct upload endpoint (replaces S3 presigned PUT when AWS is off). */
@RestController
@RequestMapping("/api/media/local")
@RequiredArgsConstructor
@Slf4j
@ConditionalOnProperty(name = "app.aws.enabled", havingValue = "false")
public class LocalMediaController {

    private final MediaUploadRegistry uploads;

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String storagePath;

    @PutMapping("/{*relativeKey}")
    public ResponseEntity<Void> upload(
            @PathVariable String relativeKey,
            jakarta.servlet.http.HttpServletRequest request,
            @AuthenticationPrincipal User user
    ) throws IOException {
        String key = relativeKey.startsWith("/") ? relativeKey.substring(1) : relativeKey;
        // Signed-in owner uploads under {userId}/...; a not-yet-signed-in guest uploads under
        // draft-{uuid}/... (minted by POST /media/draft) — same storage, same validation either
        // way, just a different owning prefix.
        String ownerPrefix = user != null ? user.getId().toString() : null;
        if (user != null) {
            if (!key.startsWith(ownerPrefix + "/")) {
                throw ApiErrors.forbidden(ErrorCode.MEDIA_PATH_FORBIDDEN);
            }
        } else if (!key.matches("^draft-[0-9a-fA-F-]{36}/.*")) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_PATH_FORBIDDEN);
        }
        if (!key.matches("(?:[0-9]+|draft-[0-9a-fA-F-]{36})/(photos|videos|documents)/[A-Za-z0-9_-]+\\.(jpg|jpeg|png|webp|mp4|mov|pdf)")) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PATH_INVALID);
        }
        Path target = Paths.get(storagePath).resolve(key).normalize();
        Path root = Paths.get(storagePath).toAbsolutePath().normalize();
        String ownerSegment = key.substring(0, key.indexOf('/'));
        if (key.contains("..") || !target.toAbsolutePath().normalize().startsWith(root.resolve(ownerSegment))) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PATH_INVALID);
        }
        boolean video = key.contains("/videos/");
        long limit = video ? ListingMediaLimits.MAX_VIDEO_BYTES : ListingMediaLimits.MAX_IMAGE_BYTES;
        ErrorCode sizeError = video ? ErrorCode.MEDIA_VIDEO_TOO_LARGE : ErrorCode.MEDIA_IMAGE_TOO_LARGE;
        if (request.getContentLengthLong() > limit) throw ApiErrors.badRequest(sizeError);
        // Bound the stream as well: Content-Length can be absent or untrusted.
        byte[] body = request.getInputStream().readNBytes((int) limit + 1);
        if (body.length > limit) throw ApiErrors.badRequest(sizeError);
        if (body.length == 0) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_REQUIRED);
        }
        // Magic-byte gate (images / mp4-family / pdf). Reject spoofed uploads.
        if (!looksLikeAllowedMedia(body)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }
        // only a key presigned and still PENDING — before, any existing file under a draft
        // folder (draft ids are visible in published guest photo URLs) could be overwritten
        uploads.requirePendingForUpload(key);
        Files.createDirectories(target.getParent());
        Files.write(target, body);
        log.debug("[DEV] Saved local media: {}", target);
        return ResponseEntity.ok().build();
    }

    private static boolean looksLikeAllowedMedia(byte[] bytes) {
        return MediaMagicBytes.looksLikeAllowedMedia(bytes);
    }
}
