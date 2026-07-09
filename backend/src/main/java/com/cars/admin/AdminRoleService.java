package com.cars.admin;

import com.cars.admin.dto.*;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminRoleService {

    private static final long SUPER_ADMIN_ROLE_ID = 1L;

    private final AdminRoleRepository roleRepository;
    private final AdminPermissionRepository permissionRepository;
    private final AdminProfileRepository adminProfileRepository;
    private final AdminPermissionService adminPermissionService;

    public List<AdminRoleResponse> listRoles(User admin) {
        adminPermissionService.requireRolesManage(admin);
        List<AdminRole> roles = new ArrayList<>(roleRepository.findAll());
        roles.sort(Comparator.comparing(AdminRole::getName));
        roles.sort((a, b) -> {
            if (a.getId().equals(SUPER_ADMIN_ROLE_ID)) return -1;
            if (b.getId().equals(SUPER_ADMIN_ROLE_ID)) return 1;
            return 0;
        });
        return roles.stream()
                .map(role -> AdminRoleResponse.from(role, adminProfileRepository.countByRole_Id(role.getId())))
                .toList();
    }

    public List<AdminPermissionResponse> listPermissions(User admin) {
        adminPermissionService.requireRolesManage(admin);
        return adminPermissionService.listAllPermissions();
    }

    @Transactional
    public AdminRoleResponse createRole(User admin, SaveAdminRoleRequest request) {
        adminPermissionService.requireRolesManage(admin);
        if (roleRepository.existsByName(request.getName())) {
            throw ApiErrors.badRequest(ErrorCode.ROLE_NAME_EXISTS);
        }
        AdminRole role = AdminRole.builder()
                .name(request.getName())
                .description(request.getDescription())
                .permissions(resolvePermissions(request))
                .build();
        return AdminRoleResponse.from(roleRepository.save(role));
    }

    @Transactional
    public AdminRoleResponse updateRole(User admin, Long id, SaveAdminRoleRequest request) {
        adminPermissionService.requireRolesManage(admin);
        AdminRole role = roleRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.ROLE_NOT_FOUND, "id", id));
        if (id.equals(SUPER_ADMIN_ROLE_ID) && !role.getName().equals(request.getName())) {
            throw ApiErrors.conflict(ErrorCode.ROLE_CANNOT_RENAME_SUPER);
        }
        if (!role.getName().equals(request.getName()) && roleRepository.existsByName(request.getName())) {
            throw ApiErrors.badRequest(ErrorCode.ROLE_NAME_EXISTS);
        }
        role.setName(request.getName());
        role.setDescription(request.getDescription());
        if (request.getPermissionIds() != null || request.getPermissions() != null) {
            if (id.equals(SUPER_ADMIN_ROLE_ID)) {
                throw ApiErrors.conflict(ErrorCode.ROLE_CANNOT_MODIFY_SUPER);
            }
            role.setPermissions(resolvePermissions(request));
        }
        return AdminRoleResponse.from(roleRepository.save(role));
    }

    @Transactional
    public AdminRoleResponse updateRolePermissions(User admin, Long id, UpdateRolePermissionsRequest request) {
        adminPermissionService.requireRolesManage(admin);
        if (id.equals(SUPER_ADMIN_ROLE_ID)) {
            throw ApiErrors.conflict(ErrorCode.ROLE_CANNOT_MODIFY_SUPER);
        }
        AdminRole role = roleRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.ROLE_NOT_FOUND, "id", id));
        role.setPermissions(resolveByIds(request.getPermissionIds()));
        return AdminRoleResponse.from(roleRepository.save(role));
    }

    @Transactional
    public void deleteRole(User admin, Long id, Long reassignRoleId) {
        adminPermissionService.requireRolesManage(admin);
        if (id.equals(SUPER_ADMIN_ROLE_ID)) {
            throw ApiErrors.conflict(ErrorCode.ROLE_CANNOT_DELETE_SUPER);
        }
        List<AdminProfile> assignedProfiles = adminProfileRepository.findAllByRoleIdWithUser(id);
        if (!assignedProfiles.isEmpty()) {
            if (reassignRoleId == null) {
                String assignees = assignedProfiles.stream()
                        .map(profile -> profile.getUser().getEmail())
                        .collect(Collectors.joining(", "));
                throw ApiErrors.of(
                        ErrorCode.ROLE_CANNOT_DELETE_ASSIGNED,
                        org.springframework.http.HttpStatus.CONFLICT,
                        java.util.Map.of(
                                "count", assignedProfiles.size(),
                                "users", assignees.isBlank() ? "" : ": " + assignees
                        )
                );
            }
            if (reassignRoleId.equals(id)) {
                throw ApiErrors.badRequest(ErrorCode.ROLE_REASSIGN_SAME);
            }
            AdminRole targetRole = roleRepository.findById(reassignRoleId)
                    .orElseThrow(() -> ApiErrors.notFound(ErrorCode.ROLE_REASSIGN_NOT_FOUND, "id", reassignRoleId));
            if (targetRole.getId().equals(SUPER_ADMIN_ROLE_ID)) {
                throw ApiErrors.badRequest(ErrorCode.ROLE_CANNOT_ASSIGN_SUPER);
            }
            for (AdminProfile profile : assignedProfiles) {
                if (profile.isSuperAdmin()) {
                    throw ApiErrors.conflict(ErrorCode.ROLE_CANNOT_REASSIGN_SUPER);
                }
                profile.setRole(targetRole);
                adminProfileRepository.save(profile);
            }
        }
        roleRepository.deleteById(id);
    }

    private Set<AdminPermission> resolvePermissions(SaveAdminRoleRequest request) {
        Set<AdminPermission> perms = new HashSet<>();
        if (request.getPermissionIds() != null && !request.getPermissionIds().isEmpty()) {
            perms.addAll(resolveByIds(request.getPermissionIds()));
        }
        if (request.getPermissions() != null && !request.getPermissions().isEmpty()) {
            perms.addAll(resolveByKeys(request.getPermissions()));
        }
        return perms;
    }

    private Set<AdminPermission> resolveByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Set.of();
        }
        List<AdminPermission> found = permissionRepository.findAllById(ids);
        return new HashSet<>(found);
    }

    private Set<AdminPermission> resolveByKeys(List<String> keys) {
        if (keys == null || keys.isEmpty()) {
            return new HashSet<>();
        }
        Set<AdminPermission> perms = new HashSet<>();
        for (String key : keys) {
            AdminPermission perm = permissionRepository.findByKey(key)
                    .orElseThrow(() -> ApiErrors.of(
                            ErrorCode.PERMISSION_UNKNOWN,
                            org.springframework.http.HttpStatus.BAD_REQUEST,
                            java.util.Map.of("key", key)));
            perms.add(perm);
        }
        return perms;
    }
}
