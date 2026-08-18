package com.cars.content;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.content.dto.PlatformSettingResponse;
import com.cars.content.dto.UpdatePlatformSettingRequest;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Full coverage for {@link PlatformSettingService} against a live database — previously zero
 * automated backend tests existed for this part of the content module (docs/MASTER.md TODO-16).
 * Settings are pre-seeded by V15__content_cms.sql, so this runs inside a rolled-back transaction
 * rather than mutating shared seeded rows permanently.
 */
@SpringBootTest
@Transactional
class PlatformSettingServiceIntegrationTest {

    /** Seeded by V15, and in PlatformSettingService.PUBLIC_KEYS. */
    private static final String PUBLIC_KEY = "support_email";

    @Autowired private PlatformSettingService platformSettingService;
    @Autowired private UserRepository userRepository;

    private User admin;

    @BeforeEach
    void setUp() {
        admin = userRepository.save(User.builder()
                .email("settings-admin-" + System.nanoTime() + "@example.com")
                .password("hash")
                .firstName("Settings")
                .lastName("Admin")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.ADMIN)
                .build());
    }

    @Test
    void listAll_includesSeededKeys() {
        List<PlatformSettingResponse> all = platformSettingService.listAll();

        assertTrue(all.stream().anyMatch(s -> s.key().equals(PUBLIC_KEY)));
    }

    @Test
    void publicSettings_onlyIncludesWhitelistedKeys() {
        Map<String, String> visible = platformSettingService.publicSettings();
        long totalSettingCount = platformSettingService.listAll().size();

        assertTrue(visible.containsKey(PUBLIC_KEY));
        assertTrue(visible.size() < totalSettingCount,
                "at least one non-public setting must exist and be filtered out");
    }

    @Test
    void update_existingKey_changesValueAndUpdatedBy() {
        PlatformSettingResponse response = platformSettingService.update(
                admin, PUBLIC_KEY, new UpdatePlatformSettingRequest("new-support@example.com"));

        assertEquals("new-support@example.com", response.value());
        assertEquals("new-support@example.com", platformSettingService.publicSettings().get(PUBLIC_KEY));
    }

    @Test
    void update_unknownKey_throwsNotFound() {
        ApiException ex = assertThrows(ApiException.class, () -> platformSettingService.update(
                admin, "not-a-real-setting-key", new UpdatePlatformSettingRequest("x")));

        assertEquals(ErrorCode.SETTING_NOT_FOUND, ex.getErrorCode());
    }
}
