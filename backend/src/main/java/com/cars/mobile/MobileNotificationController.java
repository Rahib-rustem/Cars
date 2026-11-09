package com.cars.mobile;

import com.cars.config.MobileOpenApiConfig;
import com.cars.notification.NotificationService;
import com.cars.user.User;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Mirrors {@link com.cars.notification.NotificationController}'s endpoints under the mobile
 * Bearer-token namespace — JwtAuthFilter honors Bearer tokens exclusively on /api/mobile/**
 * (see its resolveToken javadoc); the general /api/notifications endpoints are cookie-session
 * only, so mobile cannot reach them directly. Delegates straight to the same
 * {@link NotificationService} the web endpoints use — no notification business logic is
 * duplicated here.
 */
@RestController
@RequestMapping("/api/mobile/v1/notifications")
@RequiredArgsConstructor
@Tag(name = "Mobile notifications")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileNotificationController {

    private final NotificationService notificationService;
    private final com.cars.notification.NotificationPreferenceService notificationPreferenceService;

    @GetMapping
    public ResponseEntity<MobileNotificationPageResponse> getNotifications(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return ResponseEntity.ok(MobileNotificationPageResponse.from(
                notificationService.getNotifications(user.getId(), pageable)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(Map.of("count", notificationService.getUnreadCount(user.getId())));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markNotificationRead(
            @PathVariable UUID id, @AuthenticationPrincipal User user
    ) {
        notificationService.markRead(user.getId(), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllRead(@AuthenticationPrincipal User user) {
        notificationService.markAllRead(user.getId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/preferences")
    public ResponseEntity<List<com.cars.notification.NotificationPreferenceService.Preference>> getPreferences(
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(notificationPreferenceService.list(user));
    }

    @PutMapping("/preferences/{category}")
    public ResponseEntity<com.cars.notification.NotificationPreferenceService.Preference> updatePreference(
            @AuthenticationPrincipal User user,
            @PathVariable com.cars.notification.NotificationCategory category,
            @Valid @RequestBody com.cars.notification.UpdateNotificationPreferenceRequest request
    ) {
        return ResponseEntity.ok(notificationPreferenceService.set(user, category, request.enabled()));
    }
}
