package com.cars.admin;

import com.cars.admin.dto.AdminDealerResponse;
import com.cars.admin.dto.AdminUpdateDealerRequest;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.dealer.BusinessApplicationService;
import com.cars.dealer.dto.BusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationResponse;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Admin-side coverage for two things added this session: (1) the new
 * GET /admin/dealers/{id}/application lookup — legacy dealers may have no salon profile, so this is the
 * only way admin ever sees what they originally submitted; (2) that "salonEmail"/"salonPhone" on
 * AdminUpdateDealerRequest write to the *dealer's* email/phone, completely independent of the
 * account's own email/phone fields on the same request — regressing this would re-mix the two
 * concepts the whole email-separation work was about.
 */
@SpringBootTest
class AdminDealerServiceTest {

    @Autowired private AdminService adminService;
    @Autowired private BusinessApplicationService businessApplicationService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM business_applications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newUser(String label, Role role) {
        User user = userRepository.save(User.builder()
                .email("admindealertest-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Test")
                .lastName(label)
                .phone("+99450" + (3000000 + ThreadLocalRandom.current().nextInt(6000000)))
                .role(role)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    @Test
    void getDealerApplication_returnsNull_whenDealerHasNoApplicationOnFile() {
        User dealerUser = newUser("noapp", Role.DEALER);
        Dealer dealer = dealerRepository.save(Dealer.builder().companyName("No App Salon").user(dealerUser).build());

        assertNull(adminService.getDealerApplication(dealer.getId()));
    }

    @Test
    void getDealerApplication_returnsTheOriginalApplication() {
        User buyer = newUser("hasapp", Role.BUYER);
        User admin = newUser("admin1", Role.ADMIN);
        BusinessApplicationRequest request = new BusinessApplicationRequest(
                "Elnur", "Test", buyer.getEmail(), null,
                "Admin Lookup Salon MMC", "9998887", null, "https://adminlookup.az",
                null, "Test şirkəti haqqında.",
                List.of("BMW"), List.of(), null, "+994501234567",
                null, null, null, null, null, null, null, null, null, null, null
        );
        BusinessApplicationResponse submitted = businessApplicationService.submit(buyer.getId(), request);
        businessApplicationService.approve(submitted.id(), admin);
        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();

        BusinessApplicationResponse found = adminService.getDealerApplication(dealer.getId());

        assertEquals("Admin Lookup Salon MMC", found.companyName());
        assertEquals("9998887", found.taxId());
        assertEquals("https://adminlookup.az", found.website());
        assertEquals(List.of(), found.makes(), "makes are dropped without officialRequested");
        assertTrue(found.operatesSalon());
    }

    @Test
    void updateDealer_salonEmailAndSalonPhone_writeToDealer_neverToTheAccount() {
        User dealerUser = newUser("sep", Role.DEALER);
        Dealer dealer = dealerRepository.save(Dealer.builder().companyName("Separation Salon").user(dealerUser).build());
        String originalAccountEmail = dealerUser.getEmail();
        String originalAccountPhone = dealerUser.getPhone();

        AdminUpdateDealerRequest request = new AdminUpdateDealerRequest();
        request.setSalonEmail("info@separationsalon.az");
        request.setSalonPhone("+994505554433");

        AdminDealerResponse response = adminService.updateDealer(dealer.getId(), request);

        assertEquals("info@separationsalon.az", response.getPublishedProfile().getEmail(), "salon email must land on the dealer, not the account");
        assertEquals("+994505554433", response.getPublishedProfile().getPhone());
        assertEquals(originalAccountEmail, response.getEmail(), "the account's login email must be untouched by salonEmail");

        User reloadedUser = userRepository.findById(dealerUser.getId()).orElseThrow();
        assertEquals(originalAccountPhone, reloadedUser.getPhone(), "the account's login phone must be untouched by salonPhone");
    }

    @Test
    void updateDealer_accountEmailAndPhone_writeToTheUser_neverToTheDealer() {
        User dealerUser = newUser("sep2", Role.DEALER);
        Dealer dealer = dealerRepository.save(Dealer.builder().companyName("Separation Salon 2").user(dealerUser).build());
        String newAccountEmail = "newlogin-" + System.nanoTime() + "@example.com";

        AdminUpdateDealerRequest request = new AdminUpdateDealerRequest();
        request.setEmail(newAccountEmail);
        request.setPhone("+994506667788");

        AdminDealerResponse response = adminService.updateDealer(dealer.getId(), request);

        assertEquals(newAccountEmail, response.getEmail());
        assertEquals("+994506667788", response.getPhone());

        Dealer reloadedDealer = dealerRepository.findById(dealer.getId()).orElseThrow();
        assertNull(reloadedDealer.getEmail(), "the account email/phone update must not seed the dealer's own salon email");
    }
}
