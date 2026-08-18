package com.cars.account;

import com.cars.account.dto.AccountProfileUpdateRequest;
import com.cars.account.dto.AccountSummaryResponse;
import com.cars.car.CarCondition;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerRepository;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Covers GET /api/account/summary, which had zero prior coverage. A plain buyer with no
 * pending listings, business applications, or dealer review — i.e. the common case, not an
 * edge case — used to 500: AccountDeletionGuard.findBlockingReasons() called
 * EnumSet.copyOf() on an empty list, which throws IllegalArgumentException by design
 * (EnumSet.copyOf can't infer the enum type from zero elements).
 */
@SpringBootTest
class AccountServiceTest {

    @Autowired private AccountService accountService;
    @Autowired private AccountDeletionGuard accountDeletionGuard;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarService carService;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newBuyer() {
        User user = userRepository.save(User.builder()
                .email("accounttest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Test")
                .lastName("Buyer")
                .phone("+99457" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    /** Starts in PENDING_REVIEW — already enough to trip the LISTINGS deletion-block reason. */
    private void newCar(User seller) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        request.setPrice(BigDecimal.valueOf(20000 + ThreadLocalRandom.current().nextInt(10000)));
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Account Tester");
        request.setContactPhone("+994511234567");
        carService.createCar(request, seller.getId());
    }

    @Test
    void getSummary_forUserWithNoBlockingProcesses_doesNotThrow() {
        User buyer = newBuyer();

        AccountSummaryResponse summary = assertDoesNotThrow(() -> accountService.getSummary(buyer));

        assertEquals(0L, summary.getActiveListings());
        assertEquals(0L, summary.getTotalListings());
        assertTrue(summary.isCanDeleteAccount(), "no blocking reasons -> account is deletable");
        assertNull(
                summary.getCompanyName(),
                "a plain buyer has no dealer record — must not fabricate a company name");
    }

    /**
     * A DEALER user with no linked Dealer record (shouldn't normally happen, but the summary
     * must not 500 if it does — see getSummary_forUserWithNoBlockingProcesses_doesNotThrow's
     * javadoc for the exact kind of "impossible" edge case that already 500'd once here).
     */
    @Test
    void getSummary_forDealerRoleWithoutADealerRecord_doesNotThrowAndLeavesCompanyNameNull() {
        User user = newBuyer();
        user.setRole(Role.DEALER);
        userRepository.save(user);

        AccountSummaryResponse summary = assertDoesNotThrow(() -> accountService.getSummary(user));

        assertNull(summary.getCompanyName());
    }

    /**
     * Exactly the bug a real dealer hit on mobile: role and dealer identity were never surfaced
     * at all, so the app showed the generic buyer screen (and even an "apply to become a
     * business" prompt) for an already-approved Avtosalon.
     */
    @Test
    void getSummary_forApprovedDealer_returnsCompanyNameBusinessTypeAndVerifiedStatus() {
        User user = newBuyer();
        user.setRole(Role.DEALER);
        userRepository.save(user);
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("Berlin Avto Test")
                .businessType(DealerBusinessType.SHOWROOM)
                .verified(true)
                .user(user)
                .build());

        AccountSummaryResponse summary = accountService.getSummary(user);

        assertEquals(dealer.getId(), summary.getDealerId());
        assertEquals("Berlin Avto Test", summary.getCompanyName());
        assertEquals(DealerBusinessType.SHOWROOM, summary.getBusinessType());
        assertTrue(summary.isDealerVerified());
    }

    // ─── updateProfile ──────────────────────────────────────────────────────

    @Test
    void updateProfile_setsFirstAndLastName() {
        User user = newBuyer();
        AccountProfileUpdateRequest request = new AccountProfileUpdateRequest();
        request.setFirstName("Yeni");
        request.setLastName("Ad");

        AccountSummaryResponse summary = accountService.updateProfile(user, request);

        assertEquals("Yeni", summary.getFirstName());
        assertEquals("Ad", summary.getLastName());
    }

    @Test
    void updateProfile_blankFirstName_leavesExistingNameUnchanged() {
        User user = newBuyer();
        AccountProfileUpdateRequest request = new AccountProfileUpdateRequest();
        request.setFirstName("   ");

        AccountSummaryResponse summary = accountService.updateProfile(user, request);

        assertEquals("Test", summary.getFirstName(), "blank firstName must leave the original unchanged");
    }

    @Test
    void updateProfile_newEmail_updatesAndMarksUnverified() {
        User user = newBuyer();
        AccountProfileUpdateRequest request = new AccountProfileUpdateRequest();
        request.setEmail("brand-new-" + System.nanoTime() + "@example.com");

        accountService.updateProfile(user, request);

        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertEquals(request.getEmail(), reloaded.getEmail());
        assertFalse(reloaded.getEmailVerified());
    }

    @Test
    void updateProfile_emptyEmail_leavesExistingEmailUnchanged() {
        User user = newBuyer();
        String originalEmail = user.getEmail();
        AccountProfileUpdateRequest request = new AccountProfileUpdateRequest();
        request.setEmail("");

        AccountSummaryResponse summary = accountService.updateProfile(user, request);

        assertEquals(originalEmail, summary.getEmail());
    }

    @Test
    void updateProfile_sameEmailDifferentCase_isNoopNotRejectedAsDuplicate() {
        User user = newBuyer();
        AccountProfileUpdateRequest request = new AccountProfileUpdateRequest();
        request.setEmail(user.getEmail().toUpperCase());

        AccountSummaryResponse summary = assertDoesNotThrow(() -> accountService.updateProfile(user, request));

        assertEquals(user.getEmail(), summary.getEmail());
    }

    @Test
    void updateProfile_malformedEmail_throwsValidationEmail() {
        User user = newBuyer();
        AccountProfileUpdateRequest request = new AccountProfileUpdateRequest();
        request.setEmail("not-an-email");

        ApiException ex = assertThrows(ApiException.class, () -> accountService.updateProfile(user, request));

        assertEquals(ErrorCode.VALIDATION_EMAIL, ex.getErrorCode());
    }

    @Test
    void updateProfile_emailAlreadyUsedByAnotherUser_throwsEmailInUse() {
        User existing = newBuyer();
        User user = newBuyer();
        AccountProfileUpdateRequest request = new AccountProfileUpdateRequest();
        request.setEmail(existing.getEmail());

        ApiException ex = assertThrows(ApiException.class, () -> accountService.updateProfile(user, request));

        assertEquals(ErrorCode.AUTH_EMAIL_IN_USE, ex.getErrorCode());
    }

    // ─── deleteAccount / AccountDeletionGuard ──────────────────────────────

    @Test
    void deleteAccount_noBlockingProcesses_purgesTheUser() {
        User user = newBuyer();

        accountService.deleteAccount(user);

        assertFalse(userRepository.findById(user.getId()).isPresent());
    }

    @Test
    void deleteAccount_adminRole_throwsAdminManageViaAdminUsers() {
        User admin = newBuyer();
        admin.setRole(Role.ADMIN);
        userRepository.save(admin);

        ApiException ex = assertThrows(ApiException.class, () -> accountService.deleteAccount(admin));

        assertEquals(ErrorCode.ADMIN_MANAGE_VIA_ADMIN_USERS, ex.getErrorCode());
        assertTrue(userRepository.findById(admin.getId()).isPresent(), "blocked deletion must not remove the row");
    }

    @Test
    void deleteAccount_withPendingListing_throwsAccountDeleteBlockedAndDoesNotPurge() {
        User user = newBuyer();
        newCar(user);

        ApiException ex = assertThrows(ApiException.class, () -> accountService.deleteAccount(user));

        assertEquals(ErrorCode.ACCOUNT_DELETE_BLOCKED, ex.getErrorCode());
        assertTrue(userRepository.findById(user.getId()).isPresent());
    }

    @Test
    void accountDeletionGuard_userWithPendingListing_reportsListingsReason() {
        User user = newBuyer();
        newCar(user);

        var reasons = accountDeletionGuard.findBlockingReasons(user.getId());

        assertTrue(reasons.contains(AccountDeleteBlockReason.LISTINGS));
        assertTrue(accountDeletionGuard.hasBlockingProcesses(user.getId()));
    }

    @Test
    void accountDeletionGuard_userWithNoIssues_reportsNoReasons() {
        User user = newBuyer();

        var reasons = accountDeletionGuard.findBlockingReasons(user.getId());

        assertTrue(reasons.isEmpty());
        assertFalse(accountDeletionGuard.hasBlockingProcesses(user.getId()));
    }
}
