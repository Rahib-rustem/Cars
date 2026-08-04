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

        boolean linked = telegramService.linkChatToPhone(123456789L, telegramFormat);

        assertTrue(linked);
        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertEquals("123456789", reloaded.getTelegramChatId());
    }

    @Test
    void linkChatToPhone_noMatchingUser_returnsFalseWithoutThrowing() {
        boolean linked = telegramService.linkChatToPhone(999L, "994500000000");
        assertFalse(linked);
    }
}
