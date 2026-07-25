package com.cars.media;

import com.cars.media.dto.CarMediaResponse;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/cars/{carId}/media")
@RequiredArgsConstructor
public class MediaController {

    private final MediaService mediaService;

    @PostMapping
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<List<CarMediaResponse>> uploadMedia(
            @PathVariable Long carId,
            @RequestParam("files") List<MultipartFile> files,
            @AuthenticationPrincipal User user
    ) throws IOException {
        return ResponseEntity.ok(mediaService.uploadMedia(carId, user.getId(), files));
    }

    @DeleteMapping("/{mediaId}")
    @PreAuthorize("hasAnyRole('DEALER', 'ADMIN')")
    public ResponseEntity<Void> deleteMedia(
            @PathVariable Long carId,
            @PathVariable Long mediaId,
            @AuthenticationPrincipal User user
    ) {
        mediaService.deleteMedia(mediaId, user.getId());
        return ResponseEntity.noContent().build();
    }
}
