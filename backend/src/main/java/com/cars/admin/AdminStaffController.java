package com.cars.admin;

import com.cars.admin.dto.*;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/admin-users")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminStaffController {

    private final AdminStaffService adminStaffService;

    @GetMapping
    @RequirePermission("admin_users.manage")
    public ResponseEntity<List<AdminStaffResponse>> list(@AuthenticationPrincipal User admin) {
        return ResponseEntity.ok(adminStaffService.listStaff(admin));
    }

    @GetMapping("/{id}")
    @RequirePermission("admin_users.manage")
    public ResponseEntity<AdminStaffResponse> get(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(adminStaffService.getStaff(admin, id));
    }

    @PostMapping("/with-role")
    @RequirePermission("admin_users.manage")
    public ResponseEntity<AdminStaffResponse> createWithRole(
            @AuthenticationPrincipal User admin,
            @Valid @RequestBody CreateAdminStaffRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminStaffService.createStaff(admin, request));
    }

    @PutMapping("/{id}")
    @RequirePermission("admin_users.manage")
    public ResponseEntity<AdminStaffResponse> update(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @Valid @RequestBody UpdateAdminStaffRequest request
    ) {
        return ResponseEntity.ok(adminStaffService.updateStaff(admin, id, request));
    }

    @PostMapping("/{id}/assign-role")
    @RequirePermission("admin_users.manage")
    public ResponseEntity<AdminStaffResponse> assignRole(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @Valid @RequestBody AssignAdminRoleRequest request
    ) {
        return ResponseEntity.ok(adminStaffService.assignRole(admin, id, request));
    }

    @DeleteMapping("/{id}")
    @RequirePermission("admin_users.manage")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        adminStaffService.deleteStaff(admin, id);
        return ResponseEntity.noContent().build();
    }
}
