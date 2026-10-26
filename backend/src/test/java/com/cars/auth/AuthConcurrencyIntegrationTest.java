package com.cars.auth;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Races on the auth state that sequential tests cannot see: parallel OTP guesses, parallel use of
 * one OTP code, parallel rotation of one refresh token. Every worker starts on one latch.
 *
 * Needs its own (bigger) connection pool — each failing verify holds one connection and opens a
 * second for the REQUIRES_NEW attempt counter, so the test profile's pool of 3 would deadlock the
 * workers instead of racing them. That is the only reason this class has its own context.
 *
 * Tests named *_BUG assert the expected behaviour of an open bug (🐞 in CASES.md); they were run
 * without @Disabled and seen failing.
 */
@SpringBootTest(properties = "spring.datasource.hikari.maximum-pool-size=24")
class AuthConcurrencyIntegrationTest {

    private static final int WORKERS = 10;

    @Autowired private OtpService otpService;
    @Autowired private RefreshTokenService refreshTokenService;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<String> phones = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (String phone : phones) {
            for (Long id : jdbcTemplate.queryForList("SELECT id FROM users WHERE phone = ?", Long.class, phone)) {
                jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", id);
                jdbcTemplate.update("DELETE FROM users WHERE id = ?", id);
            }
            jdbcTemplate.update("DELETE FROM otp_codes WHERE phone = ?", phone);
        }
        phones.clear();
    }

    private String newPhone() {
        String phone = "+99477" + (1000000 + ThreadLocalRandom.current().nextInt(9000000));
        phones.add(phone);
        return phone;
    }

    private void seedOtp(String phone, String code) {
        jdbcTemplate.update(
                "INSERT INTO otp_codes (phone, code, expires_at, attempts, used, created_at) VALUES (?, ?, ?, 0, false, ?)",
                phone, RefreshTokenService.hash(code), LocalDateTime.now().plusMinutes(5), LocalDateTime.now());
    }

    /** Runs {@code task} on WORKERS threads released together; returns each outcome. */
    private <T> List<Object> race(Callable<T> task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(WORKERS);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Object>> futures = new ArrayList<>();
        for (int i = 0; i < WORKERS; i++) {
            futures.add(pool.submit(() -> {
                start.await();
                try {
                    return task.call();
                } catch (ApiException e) {
                    return e.getErrorCode();
                } catch (Exception e) {
                    return e;
                }
            }));
        }
        start.countDown();
        List<Object> outcomes = new ArrayList<>();
        for (Future<Object> f : futures) {
            outcomes.add(f.get(60, TimeUnit.SECONDS));
        }
        pool.shutdown();
        return outcomes;
    }

    private static long count(List<Object> outcomes, Object value) {
        return outcomes.stream().filter(value::equals).count();
    }

    /** 🐞 AUTH-CONC-001: the attempt check reads `attempts` without a row lock, so parallel wrong
     * guesses are all compared before any increment lands — more than app.otp.max-attempts (3)
     * guesses get checked against one code. */
    @Test
    @Disabled("🐞 AUTH-CONC-001 — parallel guesses bypass the 3-attempt limit; see FLOW-HEALTH.md")
    void parallelWrongGuesses_atMostThreeAreCompared_BUG() throws Exception {
        String phone = newPhone();
        seedOtp(phone, "424242");
        List<Object> outcomes = race(() -> otpService.verifyOtp(phone, "000000"));

        long compared = count(outcomes, ErrorCode.AUTH_OTP_INVALID);
        assertTrue(compared <= 3, "guesses compared against one code: " + compared + " — " + outcomes);
    }

    /** One code, parallel verifies, NEW phone: only one account and one session come out — the
     * losers' inserts hit the unique placeholder email (users.email) and roll back. */
    @Test
    void parallelVerifiesOfOneCode_newPhone_oneAccountOneSession() throws Exception {
        String phone = newPhone();
        seedOtp(phone, "424242");
        List<Object> outcomes = race(() -> otpService.verifyOtp(phone, "424242"));

        long sessions = outcomes.stream().filter(o -> o instanceof AuthSession).count();
        long accounts = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users WHERE phone = ?", Long.class, phone);
        assertEquals(1, sessions, "sessions from one code: " + outcomes);
        assertEquals(1, accounts, "accounts created for one new phone");
    }

    /** 🐞 AUTH-CONC-002: one code, parallel verifies, EXISTING account — `used` is read and set
     * without a row lock, so several requests can each receive a session from one SMS code. */
    @Test
    @Disabled("🐞 AUTH-CONC-002 — one OTP code can be redeemed more than once in parallel; see FLOW-HEALTH.md")
    void parallelVerifiesOfOneCode_existingAccount_exactlyOneSession_BUG() throws Exception {
        String phone = newPhone();
        userRepository.save(User.builder()
                .email("conc-otp-" + System.nanoTime() + "@example.com")
                .firstName("C").lastName("O").phone(phone).password("")
                .role(Role.BUYER).enabled(true).build());
        seedOtp(phone, "424242");
        List<Object> outcomes = race(() -> otpService.verifyOtp(phone, "424242"));

        long sessions = outcomes.stream().filter(o -> o instanceof AuthSession).count();
        assertEquals(1, sessions, "sessions from one code: " + outcomes);
    }

    /**
     * Two tabs refreshing at the same moment with the same cookie (or the app retrying a refresh
     * whose response was lost): the row lock serialises them, the first rotates, the others see a
     * revoked token and the reuse detector ends the whole session — including the token the first
     * one just received. This is the documented trade-off of strict reuse detection (FLOW.md §9).
     */
    @Test
    void parallelRefreshOfOneToken_oneRotates_theRestCountAsReuse_andTheSessionEnds() throws Exception {
        User user = userRepository.save(User.builder()
                .email("conc-refresh-" + System.nanoTime() + "@example.com")
                .firstName("C").lastName("R").phone(newPhone()).password("")
                .role(Role.BUYER).enabled(true).build());
        String token = refreshTokenService.issue(user);

        List<Object> outcomes = race(() -> refreshTokenService.rotate(token));

        List<AuthSession> winners = outcomes.stream()
                .filter(o -> o instanceof AuthSession).map(o -> (AuthSession) o).toList();
        assertEquals(1, winners.size(), "exactly one rotation: " + outcomes);
        assertEquals(WORKERS - 1, count(outcomes, ErrorCode.AUTH_REFRESH_REUSED), outcomes.toString());

        ApiException afterRace = org.junit.jupiter.api.Assertions.assertThrows(ApiException.class,
                () -> refreshTokenService.rotate(winners.get(0).refreshToken()));
        assertEquals(ErrorCode.AUTH_REFRESH_REUSED, afterRace.getErrorCode(),
                "the losers' reuse signal revoked the winner's new token too");
    }
}
