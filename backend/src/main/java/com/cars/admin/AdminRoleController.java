package com.cars.admin;

import com.cars.admin.dto.AdminPermissionResponse;
import com.cars.admin.dto.AdminRoleResponse;
import com.cars.admin.dto.SaveAdminRoleRequest;
import com.cars.admin.dto.UpdateRolePermissionsRequest;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/roles")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminRoleController {

    private final AdminRoleService adminRoleService;

    @GetMapping
    @RequirePermission("roles.manage")
    public ResponseEntity<List<AdminRoleResponse>> listRoles(@AuthenticationPrincipal User admin) {
        return ResponseEntity.ok(adminRoleService.listRoles(admin));
    }

    /** @deprecated use GET /api/admin/permissions */
    @GetMapping("/permissions")
    @RequirePermission("roles.manage")
    public ResponseEntity<List<AdminPermissionResponse>> listPermissions(@AuthenticationPrincipal User admin) {
        return ResponseEntity.ok(adminRoleService.listPermissions(admin));
    }

    @PostMapping
    @RequirePermission("roles.manage")
    public ResponseEntity<AdminRoleResponse> createRole(
            @AuthenticationPrincipal User admin,
            @Valid @RequestBody SaveAdminRoleRequest request
    ) {
        return ResponseEntity.ok(adminRoleService.createRole(admin, request));
    }

    @PutMapping("/{id}")
    @RequirePermission("roles.manage")
    public ResponseEntity<AdminRoleResponse> updateRole(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @Valid @RequestBody SaveAdminRoleRequest request
    ) {
        return ResponseEntity.ok(adminRoleService.updateRole(admin, id, request));
    }

    @PutMapping("/{id}/permissions")
    @RequirePermission("roles.manage")
    public ResponseEntity<AdminRoleResponse> updateRolePermissions(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @Valid @RequestBody UpdateRolePermissionsRequest request
    ) {
        return ResponseEntity.ok(adminRoleService.updateRolePermissions(admin, id, request));
    }

    @DeleteMapping("/{id}")
    @RequirePermission("roles.manage")
    public ResponseEntity<Void> deleteRole(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @RequestParam(required = false) Long reassignRoleId
    ) {
        adminRoleService.deleteRole(admin, id, reassignRoleId);
        return ResponseEntity.noContent().build();
    }
}
