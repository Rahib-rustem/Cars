package com.cars.dealer;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.dto.DealerPublicResponse;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The buyer-facing salon page — same login-phone-fallback / no-email-fallback contract as
 * DealerSalonResponseTest, but on the actual public-listing code path (a separate mapping, so a
 * fix in one doesn't guarantee the other stays correct). Inactive physical salons stay hidden.
 * Verified dealers without a physical salon are still reachable by slug so listing detail can
 * show their card.
 */
@SpringBootTest
class DealerPublicServiceTest {

    @Autowired private DealerPublicService dealerPublicService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private DealerBrandAuthorizationRepository authorizationRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)",
                    userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newUser(String label, String phone) {
        User user = userRepository.save(User.builder()
                .email("dealerpublictest-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Test")
                .lastName(label)
                .phone(phone)
                .role(Role.DEALER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Dealer newActiveDealer(String label, User user, String salonPhone, String salonEmail) {
        return dealerRepository.save(Dealer.builder()
                .companyName("Public Test Salon " + label)
                .user(user)
                .slug("public-test-salon-" + label + "-" + System.nanoTime())
                .salonStatus(SalonStatus.ACTIVE)
                .phone(salonPhone)
                .email(salonEmail)
                .build());
    }

    @Test
    void getPublicBySlug_phoneFallsBackToLoginPhone_whenSalonPhoneBlank() {
        User user = newUser("phonefallback", "+994501112233");
        Dealer dealer = newActiveDealer("a", user, null, null);

        DealerPublicResponse response = dealerPublicService.getPublicBySlug(dealer.getSlug());

        assertEquals("+994501112233", response.getPhone());
    }

    @Test
    void getPublicBySlug_contactEmail_neverFallsBackToLoginEmail() {
        User user = newUser("emailfallback", "+994501112244");
        Dealer dealer = newActiveDealer("b", user, null, null);

        DealerPublicResponse response = dealerPublicService.getPublicBySlug(dealer.getSlug());

        assertNull(response.getContactEmail(), "must never leak the dealer's personal login email to the public page");
    }

    @Test
    void getPublicBySlug_contactEmail_usesSalonEmail_whenSet() {
        User user = newUser("emailset", "+994501112255");
        Dealer dealer = newActiveDealer("c", user, null, "info@publictest.az");

        DealerPublicResponse response = dealerPublicService.getPublicBySlug(dealer.getSlug());

        assertEquals("info@publictest.az", response.getContactEmail());
    }

    @Test
    void getPublicBySlug_inactiveSalon_notFound() {
        User user = newUser("inactive", "+994501112266");
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("Inactive Salon")
                .user(user)
                .slug("inactive-salon-" + System.nanoTime())
                .salonStatus(SalonStatus.DRAFT)
                .build());

        ApiException ex = assertThrows(ApiException.class, () -> dealerPublicService.getPublicBySlug(dealer.getSlug()));
        assertEquals(ErrorCode.DEALER_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void getPublicDealers_listView_neverIncludesContactEmail() {
        User user = newUser("listview", "+994501112277");
        newActiveDealer("d", user, null, "info@listview.az");

        var page = dealerPublicService.getPublicDealers(null, PageRequest.of(0, 50));

        boolean anyLeaked = page.getContent().stream().anyMatch(d -> d.getContactEmail() != null);
        assertEquals(false, anyLeaked, "the list endpoint must never expose contact email — only the detail endpoint does");
    }

    @Test
    void getPublicBySlug_officialRepresentative_trueOnlyWithActiveGrant() {
        User user = newUser("official", "+994501112288");
        Dealer dealer = newActiveDealer("official", user, null, null);

        DealerPublicResponse before = dealerPublicService.getPublicBySlug(dealer.getSlug());
        assertEquals(false, before.isOfficialRepresentative());

        DealerBrandAuthorization grant = new DealerBrandAuthorization();
        grant.setDealer(dealer);
        grant.setMake("Changan");
        grant.setAuthorizationType(DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE);
        grant.setStatus(DealerBrandAuthorizationStatus.ACTIVE);
        authorizationRepository.save(grant);

        DealerPublicResponse after = dealerPublicService.getPublicBySlug(dealer.getSlug());
        assertEquals(true, after.isOfficialRepresentative());
    }

    @Test
    void getPublicBySlug_activeDealerWithoutPhysicalSalon_isVisibleAndInDirectory() {
        User user = newUser("nosalon", "+994501112299");
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("No Salon Motors")
                .user(user)
                .slug("no-salon-motors-" + System.nanoTime())
                .salonStatus(SalonStatus.ACTIVE)
                .operatesSalon(false)
                .verified(true)
                .build());

        DealerPublicResponse response = dealerPublicService.getPublicBySlug(dealer.getSlug());
        assertEquals("No Salon Motors", response.getCompanyName());
        assertTrue(response.isVerified());
        assertTrue(dealerPublicService.getPublicDealers(dealer.getCompanyName(), PageRequest.of(0, 20))
                .getContent().stream().anyMatch(d -> d.getId().equals(dealer.getId())),
                "published dealers appear in the directory even without a physical salon");
    }

    @Test
    void getPublicBySlug_draftDealerWithoutPhysicalSalon_notFound() {
        User user = newUser("nosalon-unverified", "+994501112200");
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("Unverified No Salon")
                .user(user)
                .slug("unverified-no-salon-" + System.nanoTime())
                .salonStatus(SalonStatus.DRAFT)
                .operatesSalon(false)
                .verified(false)
                .build());

        ApiException ex = assertThrows(ApiException.class, () -> dealerPublicService.getPublicBySlug(dealer.getSlug()));
        assertEquals(ErrorCode.DEALER_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void getPublicBySlug_exposesOptionalTagline_onDetailAndDirectory() {
        User user = newUser("tagline", "+994501112201");
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("Tagline Motors")
                .user(user)
                .slug("tagline-motors-" + System.nanoTime())
                .salonStatus(SalonStatus.ACTIVE)
                .tagline("Avtomobil lizinqi")
                .build());

        DealerPublicResponse detail = dealerPublicService.getPublicBySlug(dealer.getSlug());
        assertEquals("Avtomobil lizinqi", detail.getTagline());
        assertTrue(dealerPublicService.getPublicDealers(dealer.getCompanyName(), PageRequest.of(0, 20))
                .getContent().stream().anyMatch(d -> "Avtomobil lizinqi".equals(d.getTagline())));
    }

    @Test
    void getPublicBySlug_taglineStaysNullWhenTheDealerLeftItBlank() {
        User user = newUser("notagline", "+994501112202");
        Dealer dealer = newActiveDealer("notagline", user, null, null);

        assertNull(dealerPublicService.getPublicBySlug(dealer.getSlug()).getTagline());
    }
}
