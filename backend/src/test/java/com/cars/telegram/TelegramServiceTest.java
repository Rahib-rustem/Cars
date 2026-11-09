package com.cars.telegram;

import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Covers phone-number normalization and the contact-share → chat_id linking flow — the two
 * pieces that don't require a real network call to Telegram's API. See docs/TELEGRAM.md. */
@SpringBootTest
class TelegramServiceTest {

    @Autowired private TelegramService telegramService;
    @Autowired private UserRepository userRepository;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long id : createdUserIds) {
            userRepository.deleteById(id);
        }
        createdUserIds.clear();
    }

    private User newUser(String phone) {
        User user = userRepository.save(User.builder()
                .email("telegramtest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Test")
                .lastName("User")
                .phone(phone)
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    @Test
    void onWithAToken_offWithoutOne_orWhenSwitchedOff() {
        // No TELEGRAM_BOT_TOKEN in the test environment → off.
        assertFalse(telegramService.isEnabled());

        TelegramService service = new TelegramService(userRepository);
        org.springframework.test.util.ReflectionTestUtils.setField(service, "enabled", true);
        org.springframework.test.util.ReflectionTestUtils.setField(service, "botToken", "");
        assertFalse(service.isEnabled(), "no token → off");
        assertFalse(service.sendMessage("1", "code"), "nothing is sent while off");

        org.springframework.test.util.ReflectionTestUtils.setField(service, "botToken", "123:abc");
        assertTrue(service.isEnabled(), "a token switches it on, as before 2026-10-24");

        org.springframework.test.util.ReflectionTestUtils.setField(service, "enabled", false);
        assertFalse(service.isEnabled(), "TELEGRAM_ENABLED=false still switches it off");
    }

    @Test
    void webhookSecret_unsetLetsEveryCallThrough_setMustMatchExactly() {
        TelegramService service = new TelegramService(userRepository);
        assertTrue(service.isAuthenticWebhook(null), "no secret configured → unauthenticated, as before");
        assertTrue(service.isAuthenticWebhook("anything"));

        org.springframework.test.util.ReflectionTestUtils.setField(service, "webhookSecret", "s3cret-value");
        assertTrue(service.isAuthenticWebhook("s3cret-value"));
        assertFalse(service.isAuthenticWebhook(null), "missing header");
        assertFalse(service.isAuthenticWebhook(""), "empty header");
        assertFalse(service.isAuthenticWebhook("s3cret-valuX"), "same length, one char off");
        assertFalse(service.isAuthenticWebhook("s3cret-value "), "trailing space");
    }

    @Test
    void normalizePhone_stripsFormattingAndAddsPlus() {
        // Telegram sends contact numbers as digits only, no leading +.
        assertEquals("+994501234567", TelegramService.normalizePhone("994501234567"));
    }

    @Test
    void normalizePhone_idempotentWhenAlreadyHasPlus() {
        assertEquals("+994501234567", TelegramService.normalizePhone("+994501234567"));
    }

    @Test
    void normalizePhone_stripsSpacesAndDashes() {
        assertEquals("+994501234567", TelegramService.normalizePhone("+994 50-123-45-67"));
    }

    @Test
    void linkChatToPhone_matchingUser_setsChatId() {
        String phone = "+99450" + (1000000 + ThreadLocalRandom.current().nextInt(9000000));
        User user = newUser(phone);
        // Telegram's own shape for this phone: digits only, no +.
        String telegramFormat = phone.substring(1);

        Long linkedUserId = telegramService.linkChatToPhone(123456789L, telegramFormat);

        assertEquals(user.getId(), linkedUserId, "must link the existing account, not create a new one");
        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertEquals("123456789", reloaded.getTelegramChatId());
    }

    @Test
    void linkChatToPhone_noMatchingUser_createsAccountAndLinksIt() {
        // Mirrors OtpService#verifyOtp's "first verified contact creates the account"
        // convention — sharing a phone via Telegram must work the same for brand-new
        // numbers as it does for ones that already have an account, since this is the
        // only channel available when SMS is down.
        String phone = "+99450" + (2000000 + ThreadLocalRandom.current().nextInt(7000000));
        String telegramFormat = phone.substring(1);

        Long userId = telegramService.linkChatToPhone(777L, telegramFormat);
        createdUserIds.add(userId);

        assertNotNull(userId);
        User created = userRepository.findById(userId).orElseThrow();
        assertEquals(phone, created.getPhone());
        assertEquals(Role.BUYER, created.getRole());
        assertTrue(created.getPhoneVerified());
        assertEquals("777", created.getTelegramChatId());
    }

    @Test
    void linkChatToPhone_secondShareForSamePhone_reusesSameAccount() {
        String phone = "+99450" + (3000000 + ThreadLocalRandom.current().nextInt(6000000));
        String telegramFormat = phone.substring(1);

        Long firstLink = telegramService.linkChatToPhone(111L, telegramFormat);
        createdUserIds.add(firstLink);
        Long secondLink = telegramService.linkChatToPhone(222L, telegramFormat);

        assertEquals(firstLink, secondLink, "must not create a duplicate account for the same phone");
        User reloaded = userRepository.findById(firstLink).orElseThrow();
        assertEquals("222", reloaded.getTelegramChatId(), "chat_id moves to whichever chat shared most recently");
        assertNotEquals("111", reloaded.getTelegramChatId());
    }
}
