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
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return true; // jpeg
        }
        if (bytes.length >= 8
                && bytes[0] == (byte) 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47) {
            return true; // png
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return true; // webp
        }
        if (bytes.length >= 8
                && bytes[4] == 'f' && bytes[5] == 't' && bytes[6] == 'y' && bytes[7] == 'p') {
            return true; // mp4/mov
        }
        return bytes.length >= 5
                && bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F' && bytes[4] == '-';
    }
}
