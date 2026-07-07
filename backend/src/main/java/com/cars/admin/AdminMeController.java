package com.cars.admin;

import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/me")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminMeController {

    private final AdminPermissionService adminPermissionService;

    @GetMapping("/is-admin")
    public ResponseEntity<Map<String, Boolean>> isAdmin() {
        return ResponseEntity.ok(Map.of("isAdmin", true));
    }

    @GetMapping("/is-super-admin")
    public ResponseEntity<Map<String, Boolean>> isSuperAdmin(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(Map.of(
                "isSuperAdmin", adminPermissionService.isSuperAdmin(user.getId())
        ));
    }

    @GetMapping("/permissions")
    public ResponseEntity<Map<String, List<String>>> permissions(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(Map.of(
                "permissions", adminPermissionService.getPermissions(user)
        ));
    }
}
