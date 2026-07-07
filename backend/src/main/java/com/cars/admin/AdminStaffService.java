package com.cars.admin;

import com.cars.admin.dto.*;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminStaffService {

    private static final long SUPER_ADMIN_ROLE_ID = 1L;

    private final AdminProfileRepository adminProfileRepository;
    private final AdminRoleRepository roleRepository;
    private final UserRepository userRepository;
    private final AdminPermissionService adminPermissionService;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<AdminStaffResponse> listStaff(User actor) {
        requireAdminUsersManage(actor);
        return adminProfileRepository.findAllWithDetailsOrderByCreatedAtDesc().stream()
                .map(AdminStaffResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdminStaffResponse getStaff(User actor, Long userId) {
        requireAdminUsersManage(actor);
        return AdminStaffResponse.from(getProfileOrThrow(userId));
    }

    @Transactional
    public AdminStaffResponse createStaff(User actor, CreateAdminStaffRequest request) {
        requireAdminUsersManage(actor);

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Email already in use");
        }

        AdminRole role = resolveAssignableRole(request.getRoleId());

        User user = User.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(request.getEmail().trim().toLowerCase())
                .phone(request.getPhone().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.ADMIN)
                .build();
        user = userRepository.save(user);

        AdminProfile profile = AdminProfile.builder()
                .user(user)
                .role(role)
                .superAdmin(false)
                .build();
        profile = adminProfileRepository.save(profile);

        return AdminStaffResponse.from(profile);
    }

    @Transactional
    public AdminStaffResponse updateStaff(User actor, Long userId, UpdateAdminStaffRequest request) {
        requireAdminUsersManage(actor);
        AdminProfile profile = getProfileOrThrow(userId);
        User user = profile.getUser();

        if (profile.isSuperAdmin() && request.getRoleId() != null
                && !request.getRoleId().equals(SUPER_ADMIN_ROLE_ID)) {
            throw new IllegalStateException("Cannot change Super Admin role");
        }
        if (profile.isSuperAdmin() && Boolean.FALSE.equals(request.getEnabled())) {
            throw new IllegalStateException("Cannot disable Super Admin");
        }

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String email = request.getEmail().trim().toLowerCase();
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
                throw new IllegalArgumentException("Email already in use");
            }
            user.setEmail(email);
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            user.setPhone(request.getPhone().trim());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        if (request.getEnabled() != null) {
            user.setEnabled(request.getEnabled());
        }
        if (request.getRoleId() != null && !profile.isSuperAdmin()) {
            profile.setRole(resolveAssignableRole(request.getRoleId()));
        }

        userRepository.save(user);
        adminProfileRepository.save(profile);
        return AdminStaffResponse.from(profile);
    }

    @Transactional
    public AdminStaffResponse assignRole(User actor, Long userId, AssignAdminRoleRequest request) {
        requireAdminUsersManage(actor);
        AdminProfile profile = getProfileOrThrow(userId);

        if (profile.isSuperAdmin()) {
            throw new IllegalStateException("Cannot change Super Admin role");
        }

        if (request.getRoleId() == null) {
            profile.setRole(null);
        } else {
            profile.setRole(resolveAssignableRole(request.getRoleId()));
        }

        adminProfileRepository.save(profile);
        return AdminStaffResponse.from(profile);
    }

    @Transactional
    public void deleteStaff(User actor, Long userId) {
        requireAdminUsersManage(actor);
        AdminProfile profile = getProfileOrThrow(userId);

        if (profile.isSuperAdmin()) {
            throw new IllegalStateException("Cannot delete Super Admin");
        }

        Long targetUserId = profile.getUserId();
        adminProfileRepository.delete(profile);
        adminProfileRepository.flush();
        userRepository.deleteById(targetUserId);
        userRepository.flush();
    }

    private AdminProfile getProfileOrThrow(Long userId) {
        return adminProfileRepository.findByUserIdWithDetails(userId)
                .orElseThrow(() -> new IllegalArgumentException("Admin user not found"));
    }

    private AdminRole resolveAssignableRole(Long roleId) {
        AdminRole role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException("Role not found"));
        if (role.getId().equals(SUPER_ADMIN_ROLE_ID)) {
            throw new IllegalArgumentException("Cannot assign Super Admin role");
        }
        return role;
    }

    private void requireAdminUsersManage(User admin) {
        adminPermissionService.requireAdminUsersManage(admin);
    }
}
