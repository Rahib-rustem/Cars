package com.cars.admin;

import com.cars.admin.dto.AdminPermissionResponse;
import com.cars.admin.dto.BatchCreatePermissionsRequest;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/permissions")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminPermissionController {

    private final AdminPermissionService adminPermissionService;

    @GetMapping
    public ResponseEntity<List<AdminPermissionResponse>> listPermissions(
            @AuthenticationPrincipal User admin
    ) {
        adminPermissionService.requireRolesOrAdminUsersManage(admin);
        return ResponseEntity.ok(adminPermissionService.listAllPermissions());
    }

    @PostMapping("/batch")
    public ResponseEntity<List<AdminPermissionResponse>> createBatch(
            @AuthenticationPrincipal User admin,
            @Valid @RequestBody BatchCreatePermissionsRequest request
    ) {
        adminPermissionService.requireRolesOrAdminUsersManage(admin);
        return ResponseEntity.ok(adminPermissionService.createOrGetPermissions(request.getKeys()));
    }
}
