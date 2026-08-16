package com.cars.mobile;

import com.cars.config.MobileOpenApiConfig;
import com.cars.dealer.DealerSalonService;
import com.cars.dealer.dto.DealerSalonResponse;
import com.cars.dealer.dto.SalonProfileRequest;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Same underlying {@link DealerSalonService} the web dashboard uses at
 * {@code /api/dealers/me/salon*} — mirrored under the mobile namespace so a Bearer-token session
 * can reach it. Draft/submit/activate/deactivate carry the exact same completeness rules and
 * state machine as web; this controller adds no business logic of its own.
 */
@RestController
@RequestMapping("/api/mobile/v1/dealer/me/salon")
@RequiredArgsConstructor
@Tag(name = "Mobile dealer salon", description = "Salon profile (verification) draft/submit/activate")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileSalonController {

    private final DealerSalonService dealerSalonService;

    @GetMapping
    public ResponseEntity<DealerSalonResponse> getSalon(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerSalonService.getSalon(user.getId()));
    }

    @PutMapping
    public ResponseEntity<DealerSalonResponse> saveDraft(
            @Valid @RequestBody SalonProfileRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerSalonService.saveDraft(user.getId(), request));
    }

    @PostMapping("/submit")
    public ResponseEntity<DealerSalonResponse> submit(
            @Valid @RequestBody SalonProfileRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(dealerSalonService.submit(user.getId(), request));
    }

    @PostMapping("/activate")
    public ResponseEntity<DealerSalonResponse> activate(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerSalonService.activate(user.getId()));
    }

    @PostMapping("/deactivate")
    public ResponseEntity<DealerSalonResponse> deactivate(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(dealerSalonService.deactivate(user.getId()));
    }
}
