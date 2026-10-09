package com.cars.admin;

import com.cars.common.ApiException;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminPermissionServiceTest {

    @Mock private AdminProfileRepository adminProfileRepository;
    @Mock private AdminRoleRepository adminRoleRepository;
    @Mock private AdminPermissionRepository permissionRepository;

    private AdminPermissionService service;

    @BeforeEach
    void setUp() {
        service = new AdminPermissionService(adminProfileRepository, adminRoleRepository, permissionRepository);
    }

    private static User userWithId(long id) {
        User user = new User();
        user.setId(id);
        user.setRole(Role.ADMIN);
        return user;
    }

    /** A non-super-admin profile whose role carries the exact permission key being tested —
     * the scenario the "super-admin-only" gates (requireAdminUsersManage/requireRolesManage/
     * requireRolesOrAdminUsersManage) must reject regardless of what a custom role grants. */
    private void stubNonSuperAdminWithPermission(long userId, String permissionKey) {
        AdminPermission permission = AdminPermission.builder().id(1L).key(permissionKey).build();
        AdminRole role = AdminRole.builder().id(2L).name("Custom").permissions(Set.of(permission)).build();
        AdminProfile profile = AdminProfile.builder()
                .userId(userId)
                .superAdmin(false)
                .role(role)
                .build();
        lenient().when(adminProfileRepository.findByUserId(userId)).thenReturn(Optional.of(profile));
    }

    private void stubSuperAdmin(long userId) {
        AdminProfile profile = AdminProfile.builder().userId(userId).superAdmin(true).build();
        lenient().when(adminProfileRepository.findByUserId(userId)).thenReturn(Optional.of(profile));
    }

    @Test
    void requireAdminUsersManage_rejectsNonSuperAdmin_evenWithThePermissionKey() {
        stubNonSuperAdminWithPermission(42L, "admin_users.manage");
        ApiException ex = assertThrows(ApiException.class, () -> service.requireAdminUsersManage(userWithId(42L)));
        assertTrue(ex.getStatus().value() == 403);
    }

    @Test
    void requireAdminUsersManage_allowsSuperAdmin() {
        stubSuperAdmin(1L);
        assertDoesNotThrow(() -> service.requireAdminUsersManage(userWithId(1L)));
    }

    @Test
    void requireRolesManage_rejectsNonSuperAdmin_evenWithThePermissionKey() {
        stubNonSuperAdminWithPermission(42L, "roles.manage");
        assertThrows(ApiException.class, () -> service.requireRolesManage(userWithId(42L)));
    }

    @Test
    void requireRolesManage_allowsSuperAdmin() {
        stubSuperAdmin(1L);
        assertDoesNotThrow(() -> service.requireRolesManage(userWithId(1L)));
    }

    @Test
    void requireRolesOrAdminUsersManage_rejectsNonSuperAdmin_evenWithBothPermissionKeys() {
        AdminPermission rolesPerm = AdminPermission.builder().id(1L).key("roles.manage").build();
        AdminPermission usersPerm = AdminPermission.builder().id(2L).key("admin_users.manage").build();
        AdminRole role = AdminRole.builder().id(2L).name("Custom").permissions(Set.of(rolesPerm, usersPerm)).build();
        AdminProfile profile = AdminProfile.builder().userId(42L).superAdmin(false).role(role).build();
        when(adminProfileRepository.findByUserId(42L)).thenReturn(Optional.of(profile));

        assertThrows(ApiException.class, () -> service.requireRolesOrAdminUsersManage(userWithId(42L)));
    }

    @Test
    void hasPermissionKey_acceptsDirectMatch() {
        assertTrue(service.hasPermissionKey(List.of("cars.read"), "cars.read"));
    }

    @Test
    void hasPermissionKey_manageImpliesCrud() {
        List<String> perms = List.of("cars.manage");
        assertTrue(service.hasPermissionKey(perms, "cars.read"));
        assertTrue(service.hasPermissionKey(perms, "cars.create"));
        assertTrue(service.hasPermissionKey(perms, "cars.update"));
        assertTrue(service.hasPermissionKey(perms, "cars.delete"));
    }

    @Test
    void hasPermissionKey_wildcardGrantsAll() {
        assertTrue(service.hasPermissionKey(List.of("*"), "roles.manage"));
    }

    @Test
    void hasPermissionKey_deniesUnrelatedPermission() {
        assertFalse(service.hasPermissionKey(List.of("cars.read"), "dealers.read"));
    }
}
