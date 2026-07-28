package com.cars.account;

import com.cars.account.dto.AccountProfileUpdateRequest;
import com.cars.account.dto.AccountSummaryResponse;
import com.cars.car.CarResponse;
import com.cars.car.CarStatus;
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
@RequestMapping("/api/account")
@PreAuthorize("hasAnyRole('BUYER', 'DEALER', 'ADMIN')")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;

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

    @GetMapping("/listings")
    public ResponseEntity<Page<CarResponse>> listings(
            @AuthenticationPrincipal User user,
            @RequestParam(required = false) CarStatus status,
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(accountService.getMyListings(user.getId(), status, pageable));
    }

    @DeleteMapping
    public ResponseEntity<Void> deleteAccount(@AuthenticationPrincipal User user) {
        accountService.deleteAccount(user);
        return ResponseEntity.noContent().build();
    }
}
