package com.cars.ai;

import com.cars.admin.RequirePermission;
import com.cars.ai.dto.*;
import com.cars.user.ListingTrust;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/ai")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminAiController {

    private final AiBillingService billingService;
    private final AiSettingsService settingsService;
    private final AiUsageService usageService;
    private final AiModerationEventRepository eventRepository;
    private final UserRepository userRepository;

    @GetMapping("/dashboard")
    @RequirePermission("ai.read")
    public ResponseEntity<AiDashboardResponse> dashboard() {
        return ResponseEntity.ok(billingService.dashboard());
    }

    @GetMapping("/billing")
    @RequirePermission("ai.read")
    public ResponseEntity<List<AiBillingAccountResponse>> billing() {
        return ResponseEntity.ok(billingService.listBilling());
    }

    @PutMapping("/billing/{provider}")
    @RequirePermission("ai.manage")
    public ResponseEntity<AiBillingAccountResponse> updateBilling(
            @PathVariable String provider,
            @Valid @RequestBody UpdateAiBillingRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(billingService.updateBilling(provider, request, admin.getId()));
    }

    @GetMapping("/settings")
    @RequirePermission("ai.read")
    public ResponseEntity<List<AiSetting>> settings() {
        return ResponseEntity.ok(settingsService.listAll());
    }

    @PutMapping("/settings/{key}")
    @RequirePermission("ai.manage")
    public ResponseEntity<AiSetting> updateSetting(
            @PathVariable String key,
            @Valid @RequestBody UpdateAiSettingRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(settingsService.update(key, request.getValue(), admin.getId()));
    }

    @GetMapping("/usage")
    @RequirePermission("ai.read")
    public ResponseEntity<Page<AiUsageLogResponse>> usage(
            @PageableDefault(size = 30, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(usageService.page(pageable).map(AiUsageLogResponse::from));
    }

    @GetMapping("/events")
    @RequirePermission("ai.read")
    public ResponseEntity<Page<AiModerationEventResponse>> events(
            @RequestParam(required = false) Long carId,
            @PageableDefault(size = 30, sort = "createdAt") Pageable pageable
    ) {
        Page<AiModerationEvent> page = carId != null
                ? eventRepository.findByCarIdOrderByCreatedAtDesc(carId, pageable)
                : eventRepository.findAllByOrderByCreatedAtDesc(pageable);
        return ResponseEntity.ok(page.map(AiModerationEventResponse::from));
    }

    @PatchMapping("/users/{userId}/listing-trust")
    @RequirePermission("ai.manage")
    @Transactional
    public ResponseEntity<Map<String, Object>> updateListingTrust(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateListingTrustRequest request,
            @AuthenticationPrincipal User admin
    ) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND, "id", userId));
        ListingTrust trust = request.getListingTrust();
        user.setListingTrust(trust);
        user.setListingTrustUpdatedAt(LocalDateTime.now());
        user.setListingTrustUpdatedBy(admin.getId());
        userRepository.save(user);

        eventRepository.save(AiModerationEvent.builder()
                .userId(userId)
                .stage(ModerationStage.ADMIN)
                .decision(trust == ListingTrust.TRUSTED ? ModerationDecision.APPROVE : ModerationDecision.REVIEW)
                .provider("admin_trust")
                .message("listing_trust=" + trust.name())
                .build());

        return ResponseEntity.ok(Map.of(
                "userId", userId,
                "listingTrust", trust.name()
        ));
    }
}
