package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String storagePath;

    @PutMapping("/{*relativeKey}")
    @PreAuthorize("hasAnyRole('DEALER', 'BUYER', 'ADMIN')")
    public ResponseEntity<Void> upload(
            @PathVariable String relativeKey,
            @RequestBody byte[] body,
            @AuthenticationPrincipal User user
    ) throws IOException {
        String key = relativeKey.startsWith("/") ? relativeKey.substring(1) : relativeKey;
        if (!key.startsWith(user.getId() + "/")) {
            throw ApiErrors.forbidden(ErrorCode.MEDIA_PATH_FORBIDDEN);
        }
        Path target = Paths.get(storagePath).resolve(key).normalize();
        Path root = Paths.get(storagePath).toAbsolutePath().normalize();
        if (!target.toAbsolutePath().normalize().startsWith(root)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_PATH_INVALID);
        }
        if (body == null || body.length == 0) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_REQUIRED);
        }
        // Magic-byte gate (images / mp4-family / pdf). Reject spoofed uploads.
        if (!looksLikeAllowedMedia(body)) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_UNSUPPORTED_TYPE);
        }
        Files.createDirectories(target.getParent());
        Files.write(target, body);
        log.debug("[DEV] Saved local media: {}", target);
        return ResponseEntity.ok().build();
    }

    private static boolean looksLikeAllowedMedia(byte[] bytes) {
        return MediaMagicBytes.looksLikeAllowedMedia(bytes);
    }
}
