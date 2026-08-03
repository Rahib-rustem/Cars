package com.cars.notification;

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
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * inquiryReceived() must link private (non-dealer) sellers to /account/inquiries and dealers to
 * /dashboard/inquiries — a private seller sent to the dealer-only dashboard route previously saw
 * a notification with no way to reach the actual message (DashboardController is dealer-gated).
 */
@SpringBootTest
class NotificationServiceTest {

    @Autowired private NotificationService notificationService;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newUser(String label, Role role) {
        User user = userRepository.save(User.builder()
                .email("notiftest-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName(label)
                .lastName("Tester")
                .phone("+99457" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(role)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    @Test
    void inquiryReceived_privateSeller_linksToAccountInquiries() {
        User seller = newUser("privateSeller", Role.BUYER);

        notificationService.inquiryReceived(seller.getId(), 1L, "Toyota Camry");

        Notification n = notificationRepository
                .findByUserIdOrderByCreatedAtDesc(seller.getId(), PageRequest.of(0, 1))
                .getContent().get(0);
        assertEquals("/account/inquiries", n.getLink());
    }

    @Test
    void inquiryReceived_dealer_linksToDashboardInquiries() {
        User dealer = newUser("dealerSeller", Role.DEALER);

        notificationService.inquiryReceived(dealer.getId(), 2L, "BMW X5");

        Notification n = notificationRepository
                .findByUserIdOrderByCreatedAtDesc(dealer.getId(), PageRequest.of(0, 1))
                .getContent().get(0);
        assertEquals("/dashboard/inquiries", n.getLink());
    }
}
