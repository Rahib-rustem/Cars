package com.cars.ai;

import com.cars.admin.RequirePermission;
import com.cars.ai.dto.*;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/ai")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminAiController {

    private final AiBillingService billingService;
    private final AiSettingsService settingsService;
    private final AiUsageService usageService;
    private final AdminAiService adminAiService;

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
    public ResponseEntity<List<AiSettingResponse>> settings() {
        return ResponseEntity.ok(settingsService.listAll());
    }

    @PutMapping("/settings/{key}")
    @RequirePermission("ai.manage")
    public ResponseEntity<AiSettingResponse> updateSetting(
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
        return ResponseEntity.ok(adminAiService.events(carId, pageable));
    }

    @PatchMapping("/users/{userId}/listing-trust")
    @RequirePermission("ai.manage")
    public ResponseEntity<UpdateListingTrustResponse> updateListingTrust(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateListingTrustRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminAiService.updateListingTrust(userId, request, admin.getId()));
    }
}
