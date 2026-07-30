package com.cars.account;

import com.cars.account.dto.AccountSummaryResponse;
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
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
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
    }
}
