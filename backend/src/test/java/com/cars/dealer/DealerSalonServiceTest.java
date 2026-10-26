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
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Coverage for submit() and activate() — both gated by the same minimal requirePublishable()
 * check: company name + a reachable phone. Logo, cover, address, hours and description are
 * all optional on both actions (product decision, 2026-09-04) — they fall back to the car
 * glyph / name text on every public surface.
 */
@SpringBootTest
class DealerSalonServiceTest {

    @Autowired private DealerSalonService dealerSalonService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private com.cars.media.MediaUploadRegistry uploadRegistry;
    @org.springframework.beans.factory.annotation.Value("${app.media.local.public-url:http://localhost:8080/media/files}") private String mediaUrl;

    /** The salon's logo is the dealer's own confirmed upload (MEDIA-SEC-007), as the upload flow leaves it. */
    private String ownLogo(User user) {
        String key = user.getId() + "/photos/logo-" + java.util.UUID.randomUUID() + ".png";
        uploadRegistry.registerPending(key, user.getId(), null, "LOGO");
        uploadRegistry.markConfirmed(key, "LOGO", 300, 300);
        return mediaUrl + "/" + key;
    }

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

    @Test
    void newExternalCoverCannotBypassUploadValidation() {
        User user = newDealerUser("external-cover");
        SalonProfileRequest request = completeRequest(user);
        request.setCoverPhotoUrls(List.of("https://example.com/unvalidated.png"));
        assertThrows(ApiException.class, () -> dealerSalonService.saveDraft(user.getId(), request));
        assertThrows(ApiException.class, () -> dealerSalonService.submit(user.getId(), request));
    }

    @Test
    void existingImportedCoverIsPreservedWhenEditingProfile() {
        User user = newDealerUser("legacy-cover");
        Dealer dealer = dealerRepository.findByUserId(user.getId()).orElseThrow();
        String legacy = "https://legacy.example/imported.png";
        dealer.setCoverPhotoUrl(legacy);
        dealer.setCoverPhotoUrls(List.of(legacy));
        dealerRepository.save(dealer);
        SalonProfileRequest request = completeRequest(user);
        request.setCoverPhotoUrls(List.of(legacy));
        dealerSalonService.saveDraft(user.getId(), request);
        assertEquals(List.of(legacy), dealerRepository.findByUserId(user.getId()).orElseThrow().getPendingProfile().getCoverPhotoUrls());
    }

    private SalonProfileRequest completeRequest(User user) {
        SalonProfileRequest request = new SalonProfileRequest();
        request.setCompanyName("Complete Salon");
        request.setDescription("A fully described salon.");
        request.setLogoUrl(ownLogo(user));
        request.setCoverPhotoUrls(List.of());
        request.setAddresses(List.of("Nizami 1"));
        request.setCity("Baku");
        request.setWorkingHours("09:00 - 18:00");
        return request;
    }

    private void submitAndExpect(User user, Consumer<SalonProfileRequest> mutate, ErrorCode expected) {
        SalonProfileRequest request = completeRequest(user);
        mutate.accept(request);
        ApiException ex = assertThrows(ApiException.class, () -> dealerSalonService.submit(user.getId(), request));
        assertEquals(expected, ex.getErrorCode());
    }

    @Test
    void submit_allRequiredFieldsPresent_succeeds() {
        User user = newDealerUser("complete");

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), completeRequest(user));

        assertEquals(SalonStatus.PENDING_REVIEW, response.getSalonStatus());
    }

    @Test
    void submit_missingCompanyName_rejected() {
        User user = newDealerUser("nocompany");
        submitAndExpect(user, r -> r.setCompanyName("   "), ErrorCode.SALON_COMPANY_REQUIRED);
    }

    @Test
    void submit_missingOptionalFields_stillSucceeds() {
        User user = newDealerUser("optional");
        SalonProfileRequest request = completeRequest(user);
        request.setAddresses(List.of());
        request.setAddress(null);
        request.setCity(null);
        request.setWorkingHours(null);
        request.setDescription(null);

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), request);

        assertEquals(SalonStatus.PENDING_REVIEW, response.getSalonStatus());
    }

    @Test
    void submit_missingLogoAndCover_stillSucceeds() {
        // "Təsdiqə göndər" must never block on logo/cover — they fall back to the car glyph /
        // name text everywhere (product decision, 2026-09-04). Only company name + a phone
        // (here, the account's own — newDealerUser always sets one) are required.
        User user = newDealerUser("nologocover");
        SalonProfileRequest request = completeRequest(user);
        request.setLogoUrl(null);
        request.setCoverPhotoUrl(null);
        request.setCoverPhotoUrls(List.of());

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), request);

        assertEquals(SalonStatus.PENDING_REVIEW, response.getSalonStatus());
    }

    @Test
    void submit_noReachablePhone_rejected() {
        User user = newDealerUser("nophonesubmit");
        jdbcTemplate.update("UPDATE users SET phone = '' WHERE id = ?", user.getId());
        submitAndExpect(user, r -> r.setPhone(null), ErrorCode.SALON_PHONE_REQUIRED);
    }

    @Test
    void submit_withoutPhoneWhatsappOrEmail_stillSucceeds() {
        User user = newDealerUser("nocontact");
        SalonProfileRequest request = completeRequest(user);
        // Deliberately leave phone/whatsapp/email unset.

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), request);

        assertEquals(SalonStatus.PENDING_REVIEW, response.getSalonStatus());
    }

    @Test
    void submit_emailPersistsIntoPendingProfile() {
        User user = newDealerUser("emailpersist");
        SalonProfileRequest request = completeRequest(user);
        request.setEmail("info@salontest.az");

        DealerSalonResponse response = dealerSalonService.submit(user.getId(), request);

        assertEquals("info@salontest.az", response.getPending().getEmail());
    }

    // ── activate() — the actual "go live" gate; deliberately lighter than submit()'s: a
    // name and a reachable phone. Logo/cover fall back gracefully on every public page. ──

    private void markReady(User user) {
        Dealer dealer = dealerRepository.findByUserId(user.getId()).orElseThrow();
        dealer.setSalonStatus(SalonStatus.READY);
        dealerRepository.save(dealer);
    }

    @Test
    void activate_notReady_rejected() {
        User user = newDealerUser("notready");
        // newDealerUser leaves salonStatus at its default (NONE) — never submitted.

        ApiException ex = assertThrows(ApiException.class, () -> dealerSalonService.activate(user.getId()));
        assertEquals(ErrorCode.SALON_NOT_READY, ex.getErrorCode());
    }

    @Test
    void activate_missingCompanyName_rejected() {
        User user = newDealerUser("readynocompany");
        Dealer dealer = dealerRepository.findByUserId(user.getId()).orElseThrow();
        dealer.setCompanyName("   ");
        dealer.setSalonStatus(SalonStatus.READY);
        dealerRepository.save(dealer);

        ApiException ex = assertThrows(ApiException.class, () -> dealerSalonService.activate(user.getId()));
        assertEquals(ErrorCode.SALON_COMPANY_REQUIRED, ex.getErrorCode());
    }

    @Test
    void activate_noReachablePhone_rejected() {
        User user = newDealerUser("readynophone");
        markReady(user);
        // No dealer.phone, and no account phone either — nothing for a buyer to call.
        jdbcTemplate.update("UPDATE users SET phone = '' WHERE id = ?", user.getId());

        ApiException ex = assertThrows(ApiException.class, () -> dealerSalonService.activate(user.getId()));
        assertEquals(ErrorCode.SALON_PHONE_REQUIRED, ex.getErrorCode());
    }

    @Test
    void activate_companyAndAccountPhoneOnly_succeeds_evenWithoutLogoOrCoverOrAddress() {
        User user = newDealerUser("readyminimal");
        markReady(user);
        // No dealer.phone set explicitly — publishedFrom() falls back to the account phone,
        // and that alone must be enough to publish; no logo, cover, address or description.

        DealerSalonResponse response = dealerSalonService.activate(user.getId());

        assertEquals(SalonStatus.ACTIVE, response.getSalonStatus());
        Dealer dealer = dealerRepository.findByUserId(user.getId()).orElseThrow();
        assertFalse(dealer.isVerified(),
                "self-service publishing must never grant the admin-only trust/verified flag");
    }
}
