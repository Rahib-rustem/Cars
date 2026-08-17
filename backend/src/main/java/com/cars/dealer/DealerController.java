package com.cars.dealer;

import com.cars.dealer.dto.DealerPublicResponse;
import com.cars.dealer.dto.DealerSalonResponse;
import com.cars.dealer.dto.DealerVerificationStatusResponse;
import com.cars.dealer.dto.DealerVerificationSubmitRequest;
import com.cars.dealer.dto.ImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationResponse;
import com.cars.dealer.dto.SalonProfileRequest;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dealers")
@RequiredArgsConstructor
public class DealerController {

    private final DealerService dealerService;
    private final DealerPublicService dealerPublicService;
    private final DealerSalonService dealerSalonService;
    private final ImporterApplicationService importerApplicationService;

    @GetMapping
    public ResponseEntity<Page<DealerPublicResponse>> getDealers(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 12, sort = "companyName", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(dealerPublicService.getPublicDealers(search, pageable));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<DealerPublicResponse> getDealerBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(dealerPublicService.getPublicBySlug(slug));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DealerPublicResponse> getDealer(@PathVariable Long id) {
        return ResponseEntity.ok(dealerPublicService.getPublicById(id));
    }

    @GetMapping("/me/salon")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerSalonResponse> getSalon(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerSalonService.getSalon(user.getId()));
    }

    @GetMapping("/me/order-eligible-makes")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<java.util.List<String>> getOrderEligibleMakes(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerSalonService.getOrderEligibleMakes(user.getId()));
    }

    // Read-only — still open to an existing DEALER, who needs this to see their own past
    // application's outcome (the approved/rejected status panel on /account/business). Only
    // submitting a *new* one is BUYER-only; see submitImporterApplication below.
    @GetMapping("/me/importer-application")
    @PreAuthorize("hasAnyRole('BUYER', 'DEALER')")
    public ResponseEntity<ImporterApplicationResponse> getImporterApplication(@AuthenticationPrincipal User user) {
        ImporterApplicationResponse response = importerApplicationService.getForDealer(user.getId());
        return response == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(response);
    }

    // Business type is exclusive and BUYER-only to apply — an existing DEALER can't add/switch
    // to the other type in place (see ImporterApplicationService#submit); they must delete their
    // account and reapply fresh.
    @PostMapping("/me/importer-application")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<ImporterApplicationResponse> submitImporterApplication(
            @Valid @RequestBody ImporterApplicationRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(importerApplicationService.submit(user.getId(), request));
    }

    @PutMapping("/me/salon")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerSalonResponse> saveSalonDraft(
            @Valid @RequestBody SalonProfileRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerSalonService.saveDraft(user.getId(), request));
    }

    @PostMapping("/me/salon/submit")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerSalonResponse> submitSalon(
            @Valid @RequestBody SalonProfileRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerSalonService.submit(user.getId(), request));
    }

    @PostMapping("/me/salon/activate")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerSalonResponse> activateSalon(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerSalonService.activate(user.getId()));
    }

    @PostMapping("/me/salon/deactivate")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerSalonResponse> deactivateSalon(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerSalonService.deactivate(user.getId()));
    }

    /** @deprecated Prefer /me/salon — kept for account settings non-public fields until migrated. */
    @PutMapping("/me")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerSalonResponse> updateProfileViaSalon(
            @Valid @RequestBody SalonProfileRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerSalonService.saveDraft(user.getId(), request));
    }

    @PostMapping("/me/verify")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerSalonResponse> submitVerification(
            @Valid @RequestBody DealerVerificationSubmitRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerSalonService.submitVerification(user.getId(), request));
    }

    @GetMapping("/me/verify/status")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerVerificationStatusResponse> getVerificationStatus(
            @AuthenticationPrincipal User user
    ) {
        DealerVerificationStatusResponse response = dealerSalonService.getVerificationStatus(user.getId());
        return response == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(response);
    }
}
