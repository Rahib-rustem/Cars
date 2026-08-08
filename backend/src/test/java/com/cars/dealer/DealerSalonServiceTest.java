package com.cars.dealer;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.dto.DealerSalonResponse;
import com.cars.dealer.dto.SalonProfileRequest;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Consumer;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * Coverage for requireCompleteProfile() (indirectly, via submit() — the only way to exercise the
 * private validation) — company/address/city/hours/description/logo/cover are required to
 * submit a salon profile for review, but phone/whatsapp/email are deliberately optional extras
 * (a salon always shows *some* contact via the login-phone fallback, see
 * DealerSalonResponseTest). Regressing any of these either blocks a legitimate dealer or lets an
 * incomplete profile through to review.
 */
@SpringBootTest
class DealerSalonServiceTest {

    @Autowired private DealerSalonService dealerSalonService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM dealer_verification_requests WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newDealerUser(String label) {
        User user = userRepository.save(User.builder()
                .email("salontest-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Test")
                .lastName(label)
                .phone("+99450" + (2000000 + ThreadLocalRandom.current().nextInt(7000000)))
                .role(Role.DEALER)
                .build());
        createdUserIds.add(user.getId());
        dealerRepository.save(Dealer.builder()
                .companyName("Salon " + label)
                .user(user)
                .build());
        return user;
    }

    private SalonProfileRequest completeRequest() {
        SalonProfileRequest request = new SalonProfileRequest();
        request.setCompanyName("Complete Salon");
        request.setDescription("A fully described salon.");
        request.setLogoUrl("https://example.com/logo.png");
        request.setCoverPhotoUrls(List.of("https://example.com/cover.png"));
        request.setAddresses(List.of("Nizami 1"));
        request.setCity("Baku");
        request.setWorkingHours("09:00 - 18:00");
        return request;
    }

    private void submitAndExpect(User user, Consumer<SalonProfileRequest> mutate, ErrorCode expected) {
        SalonProfileRequest request = completeRequest();
        mutate.accept(request);
        ApiException ex = assertThrows(ApiException.class, () -> dealerSalonService.submit(user.getId(), request));
        assertEquals(expected, ex.getErrorCode());
    }

    @Test
    void submit_allRequiredFieldsPresent_succeeds() {
        User user = newDealerUser("complete");

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), completeRequest());

        assertEquals(SalonStatus.PENDING_REVIEW, response.getSalonStatus());
    }

    @Test
    void submit_missingAddress_rejected() {
        User user = newDealerUser("noaddr");
        submitAndExpect(user, r -> { r.setAddresses(List.of()); r.setAddress(null); }, ErrorCode.SALON_ADDRESS_REQUIRED);
    }

    @Test
    void submit_missingCity_rejected() {
        User user = newDealerUser("nocity");
        submitAndExpect(user, r -> r.setCity(null), ErrorCode.SALON_CITY_REQUIRED);
    }

    @Test
    void submit_missingWorkingHours_rejected() {
        User user = newDealerUser("nohours");
        submitAndExpect(user, r -> r.setWorkingHours(null), ErrorCode.SALON_HOURS_REQUIRED);
    }

    @Test
    void submit_missingDescription_rejected() {
        User user = newDealerUser("nodesc");
        submitAndExpect(user, r -> r.setDescription(null), ErrorCode.SALON_DESCRIPTION_REQUIRED);
    }

    @Test
    void submit_missingLogo_rejected() {
        User user = newDealerUser("nologo");
        submitAndExpect(user, r -> r.setLogoUrl(null), ErrorCode.SALON_LOGO_REQUIRED);
    }

    @Test
    void submit_missingCover_rejected() {
        User user = newDealerUser("nocover");
        submitAndExpect(user, r -> r.setCoverPhotoUrls(List.of()), ErrorCode.SALON_COVER_REQUIRED);
    }

    @Test
    void submit_withoutPhoneWhatsappOrEmail_stillSucceeds() {
        User user = newDealerUser("nocontact");
        SalonProfileRequest request = completeRequest();
        // Deliberately leave phone/whatsapp/email unset.

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), request);

        assertEquals(SalonStatus.PENDING_REVIEW, response.getSalonStatus());
    }

    @Test
    void submit_emailPersistsIntoPendingProfile() {
        User user = newDealerUser("emailpersist");
        SalonProfileRequest request = completeRequest();
        request.setEmail("info@salontest.az");

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), request);

        assertEquals("info@salontest.az", response.getPending().getEmail());
    }
}
