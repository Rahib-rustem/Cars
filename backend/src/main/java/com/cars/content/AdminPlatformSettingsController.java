package com.cars.content;

import com.cars.admin.RequirePermission;
import com.cars.content.dto.PlatformSettingResponse;
import com.cars.content.dto.UpdatePlatformSettingRequest;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/platform-settings")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminPlatformSettingsController {

    private final PlatformSettingService platformSettingService;

    @GetMapping
    @RequirePermission("settings.manage")
    public ResponseEntity<List<PlatformSettingResponse>> listSettings(@AuthenticationPrincipal User admin) {
        return ResponseEntity.ok(platformSettingService.listAll());
    }

    @PutMapping("/{key}")
    @RequirePermission("settings.manage")
    public ResponseEntity<PlatformSettingResponse> updateSetting(
            @AuthenticationPrincipal User admin,
            @PathVariable String key,
            @Valid @RequestBody UpdatePlatformSettingRequest request
    ) {
        return ResponseEntity.ok(platformSettingService.update(admin, key, request));
    }
}
