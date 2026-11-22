package com.cars.mobile;

import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.dealer.SalonStatus;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Proves /api/mobile/v1/dealer/profile/{slug} is real, unauthenticated (no Authorization
 * header sent below — SecurityConfig's permitAll would otherwise 401/403 this), and returns
 * 404 for a dealer that isn't public. DealerPublicServiceTest already covers the underlying
 * visibility rules in depth (inactive salon, salon verification, email fallback); this
 * only needs to prove the mobile controller + security wiring are actually connected.
 */
@SpringBootTest
@AutoConfigureMockMvc
class MobileDealerProfileControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    @Test
    void getProfile_noAuthHeaderNeeded_returnsTheActiveDealersPublicProfile() throws Exception {
        User user = userRepository.save(User.builder()
                .email("mobiledealerprofile-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Test")
                .lastName("Dealer")
                .phone("+994501119988")
                .role(Role.DEALER)
                .build());
        createdUserIds.add(user.getId());
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("Mobile Profile Test Salon")
                .user(user)
                .slug("mobile-profile-test-" + System.nanoTime())
                .salonStatus(SalonStatus.ACTIVE)
                .build());

        mockMvc.perform(get("/api/mobile/v1/dealer/profile/{slug}", dealer.getSlug()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companyName").value("Mobile Profile Test Salon"))
                .andExpect(jsonPath("$.slug").value(dealer.getSlug()))
                // the admin trust flag, not "published" (2026-11-14) — this salon was never verified
                .andExpect(jsonPath("$.verified").value(false));

        dealer.setVerified(true);
        dealerRepository.save(dealer);
        mockMvc.perform(get("/api/mobile/v1/dealer/profile/{slug}", dealer.getSlug()))
                .andExpect(jsonPath("$.verified").value(true));
    }

    @Test
    void getProfile_unknownSlug_notFound() throws Exception {
        mockMvc.perform(get("/api/mobile/v1/dealer/profile/{slug}", "does-not-exist-anywhere"))
                .andExpect(status().isNotFound());
    }
}
