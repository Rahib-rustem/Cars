package com.cars.dealer;

import com.cars.dealer.dto.DealerPublicResponse;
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

@RestController
@RequestMapping("/api/dealers")
@RequiredArgsConstructor
public class DealerController {

    private final DealerService dealerService;
    private final DealerPublicService dealerPublicService;

    @GetMapping
    public ResponseEntity<Page<DealerPublicResponse>> getDealers(
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(dealerPublicService.getPublicDealers(pageable));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<DealerPublicResponse> getDealerBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(dealerPublicService.getPublicBySlug(slug));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DealerPublicResponse> getDealer(@PathVariable Long id) {
        return ResponseEntity.ok(dealerPublicService.getPublicById(id));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Dealer> updateProfile(
            @Valid @RequestBody DealerProfileUpdateRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerService.updateProfile(user.getId(), request));
    }

    @PostMapping("/me/verify")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerVerificationRequest> submitVerification(
            @Valid @RequestBody DealerVerificationSubmitRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerService.submitVerificationRequest(user.getId(), request));
    }

    @GetMapping("/me/verify/status")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<DealerVerificationRequest> getVerificationStatus(
            @AuthenticationPrincipal User user
    ) {
        DealerVerificationRequest status = dealerService.getVerificationStatus(user.getId());
        if (status == null) return ResponseEntity.noContent().build();
        return ResponseEntity.ok(status);
    }
}
