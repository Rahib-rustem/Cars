package com.cars.mobile;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryResponse;
import com.cars.inquiry.InquiryService;
import com.cars.inquiry.InquirySender;
import com.cars.inquiry.SendInquiryRequest;
import com.cars.notification.WsTicketStore;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mobile/v1/inquiries")
@RequiredArgsConstructor
public class MobileInquiryController {

    private static final int MAX_PAGE_SIZE = 50;

    private final InquiryService inquiryService;
    private final MobileInquirySubmissionService submissionService;
    private final WsTicketStore wsTicketStore;

    @GetMapping
    public ResponseEntity<MobileInquiryPageResponse> list(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) com.cars.inquiry.InquiryDealerStatus dealerStatus
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        var pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Order.desc("lastMessageAt")));
        // dealerStatus: the salon's own stage filter (web's /dashboard/inquiries?status=); a
        // non-dealer has no such inquiries → empty page.
        var inquiries = dealerStatus == null
                ? inquiryService.getMobileInquiries(user.getId(), pageable)
                : user.getDealer() == null
                ? org.springframework.data.domain.Page.<com.cars.inquiry.Inquiry>empty(pageable)
                : inquiryService.getDealerInquiriesByStatus(user.getDealer().getId(), dealerStatus, pageable);
        var response = inquiries
                .map(inquiry -> InquiryResponse.preview(inquiry, inquiryService.viewerRole(inquiry, user)));
        return ResponseEntity.ok(MobileInquiryPageResponse.from(response));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<MobileUnreadCountResponse> unreadCount(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(new MobileUnreadCountResponse(inquiryService.countMobileUnread(user.getId())));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InquiryResponse> detail(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        Inquiry inquiry = inquiryService.getThreadForParticipant(id, user);
        return ResponseEntity.ok(InquiryResponse.from(inquiry, inquiryService.viewerRole(inquiry, user)));
    }

    @PostMapping("/listing/{listingId}")
    public ResponseEntity<InquiryResponse> create(
            @PathVariable Long listingId,
            @Valid @RequestBody SendInquiryRequest request,
            @AuthenticationPrincipal User user
    ) {
        Inquiry inquiry = inquiryService.postAsBuyer(listingId, request.getMessage(), user);
        return ResponseEntity.ok(InquiryResponse.from(inquiry, InquirySender.BUYER));
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<InquiryResponse> send(
            @PathVariable Long id,
            @RequestHeader("Idempotency-Key") String submissionKey,
            @Valid @RequestBody SendInquiryRequest request,
            @AuthenticationPrincipal User user
    ) {
        if (!submissionKey.matches("^[A-Za-z0-9_-]{16,64}$")) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_FAILED);
        }
        Inquiry inquiry = submissionService.send(id, request.getMessage(), user, submissionKey);
        return ResponseEntity.ok(InquiryResponse.from(inquiry, inquiryService.viewerRole(inquiry, user)));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<InquiryResponse> markRead(
            @PathVariable Long id,
            @AuthenticationPrincipal User user
    ) {
        Inquiry inquiry = inquiryService.markAsRead(id, user);
        return ResponseEntity.ok(InquiryResponse.from(inquiry, inquiryService.viewerRole(inquiry, user)));
    }

    @PostMapping("/realtime-ticket")
    public ResponseEntity<MobileWebSocketTicketResponse> realtimeTicket(
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(new MobileWebSocketTicketResponse(
                wsTicketStore.issue(user.getId(), user.getEmail())
        ));
    }
}
