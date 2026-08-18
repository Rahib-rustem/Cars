package com.cars.account;

import com.cars.account.dto.AccountProfileUpdateRequest;
import com.cars.account.dto.AccountSummaryResponse;
import com.cars.account.dto.EmailVerifyCodeRequest;
import com.cars.car.CarResponse;
import com.cars.car.CarStatus;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryResponse;
import com.cars.inquiry.InquiryService;
import com.cars.inquiry.InquirySender;
import com.cars.telegram.TelegramService;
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

import java.util.Map;

@RestController
@RequestMapping("/api/account")
@PreAuthorize("hasAnyRole('BUYER', 'DEALER', 'ADMIN')")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;
    private final InquiryService inquiryService;
    private final TelegramService telegramService;
    private final EmailVerificationService emailVerificationService;

    @GetMapping("/summary")
    public ResponseEntity<AccountSummaryResponse> summary(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(accountService.getSummary(user));
    }

    @PutMapping("/profile")
    public ResponseEntity<AccountSummaryResponse> updateProfile(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody AccountProfileUpdateRequest request
    ) {
        return ResponseEntity.ok(accountService.updateProfile(user, request));
    }

    /** Sends a 6-digit code to the account's current email — docs/NOTIFICATIONS.md §4.1. */
    @PostMapping("/email/verify/send")
    public ResponseEntity<Void> sendEmailVerificationCode(@AuthenticationPrincipal User user) {
        emailVerificationService.sendCode(user);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/email/verify/confirm")
    public ResponseEntity<AccountSummaryResponse> confirmEmailVerificationCode(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody EmailVerifyCodeRequest request
    ) {
        User updated = emailVerificationService.verifyCode(user, request.getCode());
        return ResponseEntity.ok(accountService.getSummary(updated));
    }

    @GetMapping("/listings")
    public ResponseEntity<Page<CarResponse>> listings(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) CarStatus status,
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(accountService.getMyListings(user.getId(), status, pageable));
    }

    /** Unified inbox — sent (as buyer) and received (on own, non-dealer listings) in one list.
     * Dealers have their own equivalent at GET /api/dealer/inquiries. */
    @GetMapping("/inquiries")
    public ResponseEntity<Page<InquiryResponse>> myInquiries(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 30, sort = "lastMessageAt") Pageable pageable
    ) {
        return ResponseEntity.ok(
                inquiryService.getMyInquiries(user.getId(), pageable)
                        .map(inq -> InquiryResponse.preview(inq, viewerRoleOf(inq, user))));
    }

    @GetMapping("/inquiries/unread-count")
    public ResponseEntity<Map<String, Long>> unreadInquiriesCount(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(Map.of("count", inquiryService.countAwaitingMyReply(user.getId())));
    }

    private static InquirySender viewerRoleOf(Inquiry inquiry, User user) {
        return inquiry.getBuyer() != null && inquiry.getBuyer().getId().equals(user.getId())
                ? InquirySender.BUYER
                : InquirySender.SELLER;
    }

    /** Whether this user has linked Telegram (OTP delivery prefers it when linked) and the
     * deep link to start linking if not. See docs/TELEGRAM.md. */
    @GetMapping("/telegram/status")
    public ResponseEntity<Map<String, Object>> telegramStatus(@AuthenticationPrincipal User user) {
        boolean enabled = telegramService.isEnabled();
        boolean linked = user.getTelegramChatId() != null;
        return ResponseEntity.ok(Map.of(
                "enabled", enabled,
                "linked", linked,
                "linkUrl", enabled ? telegramService.linkUrl() : ""
        ));
    }

    @DeleteMapping
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal User user) {
        accountService.deleteAccount(user);
        return ResponseEntity.noContent().build();
    }
}
