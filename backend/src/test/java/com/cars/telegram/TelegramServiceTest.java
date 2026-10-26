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
    void offByDefault_evenWithABotToken() {
        // No TELEGRAM_ENABLED in the test environment → the default must be off.
        assertFalse(telegramService.isEnabled());

        TelegramService service = new TelegramService(userRepository);
        org.springframework.test.util.ReflectionTestUtils.setField(service, "botToken", "123:abc");
        org.springframework.test.util.ReflectionTestUtils.setField(service, "botUsername", "avtoline_bot");
        assertFalse(service.isEnabled(), "a token alone must not switch Telegram on");
        assertFalse(service.sendMessage("1", "code"), "nothing is sent while off");

        org.springframework.test.util.ReflectionTestUtils.setField(service, "enabled", true);
        assertTrue(service.isEnabled());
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
