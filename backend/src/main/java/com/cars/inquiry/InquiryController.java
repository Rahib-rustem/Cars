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

    /** Buyer starts a thread or continues the conversation. */
    @PostMapping("/cars/{carId}/inquiries")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<InquiryResponse> postAsBuyer(
            @PathVariable Long carId,
            @Valid @RequestBody SendInquiryRequest request,
            @AuthenticationPrincipal User user
    ) {
        Inquiry thread = inquiryService.postAsBuyer(carId, request.getMessage(), user);
        return ResponseEntity.ok(InquiryResponse.from(thread, InquirySender.BUYER));
    }

    /** Current buyer's thread on this listing (204 if none). */
    @GetMapping("/cars/{carId}/inquiries/mine")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<InquiryResponse> myThread(
            @PathVariable Long carId,
            @AuthenticationPrincipal User user
    ) {
        return inquiryService.getThreadForBuyer(carId, user)
                .map(inq -> InquiryResponse.from(inq, InquirySender.BUYER))
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/inquiries/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<InquiryResponse> getThread(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        Inquiry thread = inquiryService.getThreadForParticipant(id, user);
        InquirySender role = thread.getBuyer() != null && thread.getBuyer().getId().equals(user.getId())
                ? InquirySender.BUYER
                : InquirySender.SELLER;
        return ResponseEntity.ok(InquiryResponse.from(thread, role));
    }

    @PostMapping("/inquiries/{id}/messages")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<InquiryResponse> postMessage(
            @PathVariable Long id,
            @Valid @RequestBody SendInquiryRequest request,
            @AuthenticationPrincipal User user
    ) {
        Inquiry thread = inquiryService.postMessage(id, request.getMessage(), user);
        InquirySender role = thread.getBuyer() != null && thread.getBuyer().getId().equals(user.getId())
                ? InquirySender.BUYER
                : InquirySender.SELLER;
        return ResponseEntity.ok(InquiryResponse.from(thread, role));
    }

    @GetMapping("/dealer/inquiries")
    @PreAuthorize("hasRole('DEALER')")
    public ResponseEntity<Page<InquiryResponse>> getDealerInquiries(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        Long dealerId = user.getDealer().getId();
        return ResponseEntity.ok(
                inquiryService.getDealerInquiries(dealerId, pageable)
                        .map(inq -> InquiryResponse.preview(inq, InquirySender.SELLER)));
    }

    @GetMapping("/buyer/inquiries")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<InquiryResponse>> getBuyerInquiries(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 20, sort = "lastMessageAt") Pageable pageable
    ) {
        return ResponseEntity.ok(
                inquiryService.getBuyerInquiries(user.getId(), pageable)
                        .map(inq -> InquiryResponse.preview(inq, InquirySender.BUYER)));
    }

    @PatchMapping("/inquiries/{id}/read")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<InquiryResponse> markRead(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        Inquiry thread = inquiryService.markAsRead(id, user);
        InquirySender role = thread.getBuyer() != null && thread.getBuyer().getId().equals(user.getId())
                ? InquirySender.BUYER
                : InquirySender.SELLER;
        return ResponseEntity.ok(InquiryResponse.from(thread, role));
    }
}
