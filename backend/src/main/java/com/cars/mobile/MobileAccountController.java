package com.cars.mobile;

import com.cars.account.AccountService;
import com.cars.account.dto.AccountProfileUpdateRequest;
import com.cars.account.dto.AccountSummaryResponse;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.config.MobileOpenApiConfig;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mobile/v1/account")
@RequiredArgsConstructor
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
@Tag(name = "Mobile account", description = "Native account profile operations")
public class MobileAccountController {

    private final AccountService accountService;

    @GetMapping("/profile")
    public ResponseEntity<AccountSummaryResponse> profile(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(accountService.getSummary(requireUser(user)));
    }

    @PutMapping("/profile")
    public ResponseEntity<AccountSummaryResponse> updateProfile(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody AccountProfileUpdateRequest request
    ) {
        return ResponseEntity.ok(accountService.updateProfile(requireUser(user), request));
    }

    private static User requireUser(User user) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        return user;
    }
}
