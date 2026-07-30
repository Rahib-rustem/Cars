package com.cars.inquiry;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Coverage for buyer↔seller messaging: thread creation/reuse, cross-role replies, the
 * authorization boundary (only the buyer or the listing's seller may read/post — nobody else),
 * a seller can't message their own listing, and unread state flips correctly per sender. Zero
 * backend coverage existed before this — only the e2e happy path exercised it.
 */
@SpringBootTest
class InquiryServiceTest {

    @Autowired private InquiryService inquiryService;
    @Autowired private CarRepository carRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM inquiry_messages WHERE inquiry_id IN (SELECT id FROM inquiries WHERE buyer_id = ? OR car_id IN (SELECT id FROM cars WHERE owner_id = ?))",
                    userId, userId);
            jdbcTemplate.update(
                    "DELETE FROM inquiries WHERE buyer_id = ? OR car_id IN (SELECT id FROM cars WHERE owner_id = ?)",
                    userId, userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newUser(String label) {
        User user = userRepository.save(User.builder()
                .email("inquirytest-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName(label)
                .lastName("Tester")
                .phone("+99457" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Car newActiveListing(User seller) {
        return carRepository.save(Car.builder()
                .make("Toyota").model("Camry").year(2018)
                .price(BigDecimal.valueOf(25000)).mileage(80000).color("Ağ")
                .fuelType(FuelType.GASOLINE).transmission(Transmission.AUTOMATIC)
                .condition(CarCondition.USED).location("Bakı")
                .contactPhone("+994551234567")
                .owner(seller)
                .status(CarStatus.ACTIVE)
                .isOfficial(false).hasShowroom(false).vinVerified(false)
                .availableByOrder(false).creditAvailable(false).barterPossible(false)
                .hasHit(false).painted(false).forParts(false)
                .build());
    }

    @Test
    void postAsBuyer_createsThread_thenReusesItOnSecondMessage() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);

        Inquiry first = inquiryService.postAsBuyer(car.getId(), "Salam, satılırmı?", buyer);
        assertEquals(1, first.getMessages().size());
        assertFalse(first.isRead(), "unread until the seller responds");

        Inquiry second = inquiryService.postAsBuyer(car.getId(), "Qiymətdə endirim varmı?", buyer);

        assertEquals(first.getId(), second.getId(), "same buyer + same car must reuse the thread");
        assertEquals(2, second.getMessages().size());
    }

    @Test
    void postAsBuyer_onOwnListing_rejected() {
        User seller = newUser("seller");
        Car car = newActiveListing(seller);

        ApiException ex = assertThrows(ApiException.class,
                () -> inquiryService.postAsBuyer(car.getId(), "Salam", seller));
        assertEquals(ErrorCode.INQUIRY_OWN_LISTING, ex.getErrorCode());
    }

    @Test
    void postAsBuyer_blankMessage_rejected() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);

        ApiException ex = assertThrows(ApiException.class,
                () -> inquiryService.postAsBuyer(car.getId(), "   ", buyer));
        assertEquals(ErrorCode.VALIDATION_REQUIRED, ex.getErrorCode());
    }

    @Test
    void sellerReply_flipsUnreadForBuyer_readForSeller() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);

        Inquiry replied = inquiryService.postMessage(thread.getId(), "Bəli, satılır", seller);

        assertEquals(2, replied.getMessages().size());
        assertEquals(InquirySender.SELLER, replied.getMessages().get(1).getSender());
        assertTrue(replied.isRead(), "read flips true once the seller (owner) has responded");
    }

    @Test
    void postMessage_byUnrelatedThirdParty_forbidden() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        User stranger = newUser("stranger");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);

        ApiException ex = assertThrows(ApiException.class,
                () -> inquiryService.postMessage(thread.getId(), "Mən də soruşuram", stranger));
        assertEquals(ErrorCode.AUTH_FORBIDDEN, ex.getErrorCode());
    }

    @Test
    void getThreadForParticipant_deniesNonParticipants() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        User stranger = newUser("stranger");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);

        assertEquals(thread.getId(), inquiryService.getThreadForParticipant(thread.getId(), buyer).getId());
        assertEquals(thread.getId(), inquiryService.getThreadForParticipant(thread.getId(), seller).getId());
        assertThrows(ApiException.class, () -> inquiryService.getThreadForParticipant(thread.getId(), stranger));
    }

    @Test
    void markAsRead_onlyByOwningSeller() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);
        assertFalse(thread.isRead());

        ApiException ex = assertThrows(ApiException.class,
                () -> inquiryService.markAsRead(thread.getId(), buyer));
        assertEquals(ErrorCode.AUTH_FORBIDDEN, ex.getErrorCode());

        Inquiry marked = inquiryService.markAsRead(thread.getId(), seller);
        assertTrue(marked.isRead());
    }
}
