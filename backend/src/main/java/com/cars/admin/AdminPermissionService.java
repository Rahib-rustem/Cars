package com.cars.admin;

import com.cars.admin.dto.AdminPermissionResponse;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminPermissionService {

    private static final long SUPER_ADMIN_ROLE_ID = 1L;

    private final AdminProfileRepository adminProfileRepository;
    private final AdminRoleRepository adminRoleRepository;
    private final AdminPermissionRepository permissionRepository;

    public boolean hasAnyAdmin() {
        return adminProfileRepository.count() > 0;
    }

    public boolean isSuperAdmin(Long userId) {
        return adminProfileRepository.findByUserId(userId)
                .map(AdminProfile::isSuperAdmin)
                .orElse(false);
    }

    public List<String> getPermissions(User user) {
        if (user.getRole() != com.cars.user.Role.ADMIN) {
            return List.of();
        }
        return adminProfileRepository.findByUserId(user.getId())
                .map(profile -> {
                    if (profile.isSuperAdmin()) {
                        return List.of("*");
                    }
                    if (profile.getRole() == null || profile.getRole().getPermissions() == null) {
                        return List.<String>of();
                    }
                    return profile.getRole().getPermissions().stream()
                            .map(AdminPermission::getKey)
                            .toList();
                })
                .orElse(List.of());
    }

    public List<AdminPermissionResponse> listAllPermissions() {
        return permissionRepository.findAllByOrderByKeyAsc().stream()
                .map(AdminPermissionResponse::from)
                .toList();
    }

    @Transactional
    public AdminPermissionResponse createOrGetPermission(String key) {
        return permissionRepository.findByKey(key)
                .map(AdminPermissionResponse::from)
                .orElseGet(() -> {
                    AdminPermission created = permissionRepository.save(AdminPermission.builder()
                            .key(key)
                            .description("Permission for " + key)
                            .build());
                    return AdminPermissionResponse.from(created);
                });
    }

    @Transactional
    public List<AdminPermissionResponse> createOrGetPermissions(List<String> keys) {
        List<AdminPermissionResponse> result = new ArrayList<>();
        for (String key : keys) {
            result.add(createOrGetPermission(key));
        }
        return result;
    }

    public void requireRolesManage(User admin) {
        requirePermission(admin, "roles.manage");
    }

    public void requireAdminUsersManage(User admin) {
        requirePermission(admin, "admin_users.manage");
    }

    public void requireStatisticsOrDashboardRead(User admin) {
        if (isSuperAdmin(admin.getId())) {
            return;
        }
        List<String> perms = getPermissions(admin);
        if (hasPermissionKey(perms, "statistics.read") || hasPermissionKey(perms, "dashboard.read")) {
            return;
        }
        throw new AccessDeniedException("dashboard.read or statistics.read required");
    }

    /** Roles page or inline role creation on admin-users page */
    public void requireRolesOrAdminUsersManage(User admin) {
        if (isSuperAdmin(admin.getId())) {
            return;
        }
        List<String> perms = getPermissions(admin);
        if (perms.contains("*")
                || hasPermissionKey(perms, "roles.manage")
                || hasPermissionKey(perms, "admin_users.manage")) {
            return;
        }
        throw new org.springframework.security.access.AccessDeniedException(
                "roles.manage or admin_users.manage required"
        );
    }

    public void requirePermission(User admin, String permissionKey) {
        if (isSuperAdmin(admin.getId())) {
            return;
        }
        List<String> perms = getPermissions(admin);
        if (hasPermissionKey(perms, permissionKey)) {
            return;
        }
        throw new AccessDeniedException(permissionKey + " required");
    }

    /** Checks direct key, wildcard, or legacy *.manage covering CRUD actions. */
    public boolean hasPermissionKey(List<String> perms, String permissionKey) {
        if (perms.contains("*") || perms.contains(permissionKey)) {
            return true;
        }
        int dot = permissionKey.lastIndexOf('.');
        if (dot <= 0) {
            return false;
        }
        String module = permissionKey.substring(0, dot);
        String action = permissionKey.substring(dot + 1);
        if (!perms.contains(module + ".manage")) {
            return false;
        }
        return switch (action) {
            case "read", "create", "update", "delete", "write" -> true;
            default -> false;
        };
    }

    /** First registered admin only — super admin with seeded Super Admin role */
    @Transactional
    public AdminProfile createFirstSuperAdminProfile(User user) {
        if (hasAnyAdmin()) {
            throw new IllegalStateException("Admin already exists");
        }
        AdminRole superAdminRole = adminRoleRepository.findById(SUPER_ADMIN_ROLE_ID)
                .orElseThrow(() -> new IllegalStateException("Super Admin role not seeded"));

        AdminProfile profile = AdminProfile.builder()
                .user(user)
                .role(superAdminRole)
                .superAdmin(true)
                .build();
        return adminProfileRepository.save(profile);
    }
}
