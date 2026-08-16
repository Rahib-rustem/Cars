package com.cars.account;

import com.cars.account.dto.AccountSummaryResponse;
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

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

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
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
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
}
