package com.cars.notification;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.ClientIp;
import com.cars.config.MobileOpenApiConfig;
import com.cars.user.User;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mobile/v1/devices")
@RequiredArgsConstructor
@Validated
@Tag(name = "Mobile devices", description = "Authenticated push subscription lifecycle")
@SecurityRequirement(name = MobileOpenApiConfig.BEARER_SCHEME)
public class MobileDeviceController {

    private final PushSubscriptionService service;
    private final MobileDeviceRateLimiter rateLimiter;

    @PostMapping
    public ResponseEntity<DeviceRegistrationResponse> register(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody RegisterDeviceRequest request,
            HttpServletRequest httpRequest
    ) {
        User authenticated = requireUser(user);
        rateLimiter.checkAndRecord(
                authenticated.getId(), request.deviceId(), ClientIp.from(httpRequest));
        return ResponseEntity.ok(service.register(authenticated.getId(), request));
    }

    @DeleteMapping("/{deviceId}")
    public ResponseEntity<Void> revoke(
            @AuthenticationPrincipal User user,
            @PathVariable @Size(min = 1, max = 128) String deviceId
    ) {
        service.revoke(requireUser(user).getId(), deviceId);
        return ResponseEntity.noContent().build();
    }

    private static User requireUser(User user) {
        if (user == null) throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        return user;
    }
}
