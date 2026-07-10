package com.cars.inquiry;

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
@RequestMapping("/api")
@RequiredArgsConstructor
public class InquiryController {

    private final InquiryService inquiryService;

    @PostMapping("/cars/{carId}/inquiries")
    public ResponseEntity<Inquiry> createInquiry(
            @PathVariable Long carId,
            @Valid @RequestBody SendInquiryRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(inquiryService.createInquiry(carId, request.getMessage(), user));
    }

    @GetMapping("/dealer/inquiries")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Page<Inquiry>> getDealerInquiries(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        Long dealerId = user.getDealer().getId();
        return ResponseEntity.ok(inquiryService.getDealerInquiries(dealerId, pageable));
    }

    @GetMapping("/buyer/inquiries")
    @PreAuthorize("hasRole('BUYER')")
    public ResponseEntity<Page<Inquiry>> getBuyerInquiries(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return ResponseEntity.ok(inquiryService.getBuyerInquiries(user.getId(), pageable));
    }

    @PatchMapping("/inquiries/{id}/read")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Inquiry> markRead(@PathVariable Long id) {
        return ResponseEntity.ok(inquiryService.markAsRead(id));
    }
}
