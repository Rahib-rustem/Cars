package com.cars.admin;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@ExtendWith(MockitoExtension.class)
class AdminPermissionServiceTest {

    @Mock
    private AdminProfileRepository adminProfileRepository;
    @Mock
    private AdminRoleRepository adminRoleRepository;
    @Mock
    private AdminPermissionRepository permissionRepository;

    private AdminPermissionService service;

    @BeforeEach
    void setUp() {
        service = new AdminPermissionService(adminProfileRepository, adminRoleRepository, permissionRepository);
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
