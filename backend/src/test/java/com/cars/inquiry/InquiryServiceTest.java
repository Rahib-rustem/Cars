package com.cars.inquiry;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.dealer.DealerBusinessType;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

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
    @Autowired private InquiryMessageRepository inquiryMessageRepository;
    @Autowired private CarRepository carRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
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
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ? OR dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId, userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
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
        assertTrue(thread.isBuyerRead(), "buyer's own message is read for them");

        Inquiry replied = inquiryService.postMessage(thread.getId(), "Bəli, satılır", seller);

        assertEquals(2, replied.getMessages().size());
        assertEquals(InquirySender.SELLER, replied.getMessages().get(1).getSender());
        assertTrue(replied.isRead(), "read flips true once the seller (owner) has responded");
        assertFalse(replied.isBuyerRead(), "seller's reply is unread for the buyer until they open it");
    }

    @Test
    void buyerRead_symmetricWithSellerRead_perParticipant() {
        User seller = newUser("seller2");
        User buyer = newUser("buyer2");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);
        assertFalse(thread.isRead(), "unread for seller — buyer just wrote");
        assertTrue(thread.isBuyerRead(), "read for buyer — it's their own message");

        // Seller opens it without replying.
        Inquiry sellerViewed = inquiryService.markAsRead(thread.getId(), seller);
        assertTrue(sellerViewed.isRead());
        assertTrue(sellerViewed.isBuyerRead(), "unaffected by the seller marking their own side read");

        // Seller replies.
        Inquiry replied = inquiryService.postMessage(thread.getId(), "Salam, bəli satılır", seller);
        assertTrue(replied.isRead());
        assertFalse(replied.isBuyerRead(), "new seller message is unread for the buyer again");

        // Buyer opens it without replying.
        Inquiry buyerViewed = inquiryService.markAsRead(thread.getId(), buyer);
        assertTrue(buyerViewed.isBuyerRead());
        assertTrue(buyerViewed.isRead(), "unaffected by the buyer marking their own side read");
    }

    @Test
    void postMessage_withSubmissionKey_isIdempotentOnRetry() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);

        Inquiry first = inquiryService.postMessage(
                thread.getId(), "Bəli, satılır", seller, "retry-key-0001");
        Inquiry retried = inquiryService.postMessage(
                thread.getId(), "Bəli, satılır", seller, "retry-key-0001");

        assertEquals(2, first.getMessages().size(), "buyer's opener plus the seller's first reply");
        assertEquals(
                2, retried.getMessages().size(), "retry with the same key must not append a second message");
    }

    @Test
    void postMessage_withDifferentSubmissionKeys_appendsSeparateMessages() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);

        inquiryService.postMessage(thread.getId(), "Bəli, satılır", seller, "key-a");
        Inquiry second = inquiryService.postMessage(thread.getId(), "Başqa mesaj", seller, "key-b");

        assertEquals(3, second.getMessages().size());
    }

    @Test
    void inquiryMessageRepository_rejectsDuplicateSubmissionKeyForSameUser() {
        User seller = newUser("seller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);

        inquiryMessageRepository.saveAndFlush(InquiryMessage.builder()
                .inquiry(thread)
                .sender(InquirySender.SELLER)
                .body("first")
                .mobileSubmissionUserId(seller.getId())
                .mobileSubmissionKey("race-key")
                .build());

        assertThrows(DataIntegrityViolationException.class, () -> inquiryMessageRepository.saveAndFlush(
                InquiryMessage.builder()
                        .inquiry(thread)
                        .sender(InquirySender.SELLER)
                        .body("second")
                        .mobileSubmissionUserId(seller.getId())
                        .mobileSubmissionKey("race-key")
                        .build()));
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
    void getOwnerInquiries_returnsOnlyInquiriesOnThatOwnersListings() {
        User seller = newUser("seller");
        User otherSeller = newUser("otherSeller");
        User buyer = newUser("buyer");
        Car car = newActiveListing(seller);
        Car otherCar = newActiveListing(otherSeller);

        inquiryService.postAsBuyer(car.getId(), "Salam, satılırmı?", buyer);
        inquiryService.postAsBuyer(otherCar.getId(), "Bu da satılırmı?", buyer);

        var page = inquiryService.getOwnerInquiries(seller.getId(), org.springframework.data.domain.PageRequest.of(0, 20));

        assertEquals(1, page.getTotalElements());
        assertEquals(car.getId(), page.getContent().get(0).getCar().getId());
    }

    @Test
    void getMyInquiries_combinesSentAndReceivedInOneList() {
        User me = newUser("me");
        User otherSeller = newUser("otherSeller");
        User otherBuyer = newUser("otherBuyer");
        Car myCar = newActiveListing(me);
        Car theirCar = newActiveListing(otherSeller);

        // I sent this one (as buyer on someone else's car)
        inquiryService.postAsBuyer(theirCar.getId(), "Salam, satılırmı?", me);
        // I received this one (as owner of my own car)
        inquiryService.postAsBuyer(myCar.getId(), "Bu maşın hələ satılırmı?", otherBuyer);

        var page = inquiryService.getMyInquiries(me.getId(), org.springframework.data.domain.PageRequest.of(0, 20));

        assertEquals(2, page.getTotalElements());
    }

    @Test
    void countAwaitingMyReply_countsBothDirections() {
        User me = newUser("me2");
        User otherSeller = newUser("otherSeller2");
        User otherBuyer = newUser("otherBuyer2");
        Car myCar = newActiveListing(me);
        Car theirCar = newActiveListing(otherSeller);

        // Received: buyer wrote to me, awaiting my reply as seller
        inquiryService.postAsBuyer(myCar.getId(), "Salam", otherBuyer);
        assertEquals(1, inquiryService.countAwaitingMyReply(me.getId()));

        // Sent: I wrote to another seller, awaiting their reply — not mine
        Inquiry sent = inquiryService.postAsBuyer(theirCar.getId(), "Salam", me);
        assertEquals(1, inquiryService.countAwaitingMyReply(me.getId()));

        // That seller replies — now it's awaiting my reply too
        inquiryService.postMessage(sent.getId(), "Bəli", otherSeller);
        assertEquals(2, inquiryService.countAwaitingMyReply(me.getId()));
    }

    @Test
    void countAwaitingMyReply_sellerSide_clearsOnMarkAsRead_evenWithoutReplying() {
        User me = newUser("me3");
        User buyer = newUser("buyer3");
        Car myCar = newActiveListing(me);

        Inquiry received = inquiryService.postAsBuyer(myCar.getId(), "Salam", buyer);
        assertEquals(1, inquiryService.countAwaitingMyReply(me.getId()));

        // Opening the thread marks it read without sending a reply — must clear the count.
        inquiryService.markAsRead(received.getId(), me);
        assertEquals(0, inquiryService.countAwaitingMyReply(me.getId()));
    }

    @Test
    void markAsRead_byParticipants_deniedForStrangers() {
        User seller = newUser("seller3");
        User buyer = newUser("buyer4");
        User stranger = newUser("stranger2");
        Car car = newActiveListing(seller);
        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);
        assertFalse(thread.isRead());

        ApiException ex = assertThrows(ApiException.class,
                () -> inquiryService.markAsRead(thread.getId(), stranger));
        assertEquals(ErrorCode.AUTH_FORBIDDEN, ex.getErrorCode());

        // Buyer marking their own (already-read) side is a legitimate no-op, not forbidden.
        Inquiry buyerMarked = inquiryService.markAsRead(thread.getId(), buyer);
        assertTrue(buyerMarked.isBuyerRead());

        Inquiry sellerMarked = inquiryService.markAsRead(thread.getId(), seller);
        assertTrue(sellerMarked.isRead());
    }

    @Test
    @Transactional // keeps the Hibernate session open so InquiryResponse.from() can touch car.media
    void sellerSeesBuyersCurrentName_notTheSnapshotFromWhenTheyFirstMessaged() {
        User seller = newUser("seller4");
        User buyer = userRepository.save(User.builder()
                .email("nameless-buyer-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("")
                .lastName("")
                .phone("+99457" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(buyer.getId());
        Car car = newActiveListing(seller);

        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam, satılırmı?", buyer);
        InquiryResponse beforeName = InquiryResponse.from(thread, InquirySender.SELLER);
        assertEquals(buyer.getPhone(), beforeName.getContactName(), "no name yet — falls back to phone");

        buyer.setFirstName("Kamran");
        buyer.setLastName("Hüseynov");
        userRepository.save(buyer);

        Inquiry reloaded = inquiryService.getThreadForParticipant(thread.getId(), seller);
        InquiryResponse afterName = InquiryResponse.from(reloaded, InquirySender.SELLER);
        assertEquals("Kamran Hüseynov", afterName.getContactName(), "must reflect the buyer's current profile, not the stale snapshot");
    }

    private Car newDealerListing(Dealer dealer) {
        return carRepository.save(Car.builder()
                .make("BMW").model("X5").year(2020)
                .price(BigDecimal.valueOf(55000)).mileage(40000).color("Qara")
                .fuelType(FuelType.GASOLINE).transmission(Transmission.AUTOMATIC)
                .condition(CarCondition.USED).location("Bakı")
                .contactPhone("+994551234567")
                .dealer(dealer)
                .status(CarStatus.ACTIVE)
                .isOfficial(false).hasShowroom(false).vinVerified(false)
                .availableByOrder(false).creditAvailable(false).barterPossible(false)
                .hasHit(false).painted(false).forParts(false)
                .build());
    }

    @Test
    @Transactional // keeps the Hibernate session open so InquiryResponse.from() can touch car.dealer.user
    void buyerViewingDealerListing_seesSalonEmail_neverThePersonalLoginEmail() {
        User dealerUser = userRepository.save(User.builder()
                .email("dealer-personal-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Rauf")
                .lastName("Dealer")
                .phone("+99457" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.DEALER)
                .build());
        createdUserIds.add(dealerUser.getId());
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("Test Inquiry Salon")
                .user(dealerUser)
                .email("info@inquirysalon.az")
                .build());
        Car car = newDealerListing(dealer);
        User buyer = newUser("dealerbuyer");

        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam, satılırmı?", buyer);
        InquiryResponse buyerView = InquiryResponse.from(thread, InquirySender.BUYER);

        assertEquals("info@inquirysalon.az", buyerView.getContactEmail(),
                "buyer must see the salon's own email — never the dealer's personal login email");
    }

    @Test
    @Transactional
    void buyerViewingDealerListing_withNoSalonEmailSet_showsNoEmail_notThePersonalOne() {
        User dealerUser = userRepository.save(User.builder()
                .email("dealer-personal2-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Kamil")
                .lastName("Dealer")
                .phone("+99457" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.DEALER)
                .build());
        createdUserIds.add(dealerUser.getId());
        Dealer dealer = dealerRepository.save(Dealer.builder()
                .companyName("Emailless Salon")
                .user(dealerUser)
                .build());
        Car car = newDealerListing(dealer);
        User buyer = newUser("dealerbuyer2");

        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam, satılırmı?", buyer);
        InquiryResponse buyerView = InquiryResponse.from(thread, InquirySender.BUYER);

        assertEquals("", buyerView.getContactEmail(), "no salon email set — must stay blank, not fall back to the dealer's personal email");
    }

    @Test
    void showroomAndImporter_canManageInquiriesOnlyForTheirOwnListings() {
        for (DealerBusinessType businessType : DealerBusinessType.values()) {
            User businessUser = userRepository.save(User.builder()
                    .email("inquiry-business-" + businessType + "-" + System.nanoTime() + "@example.com")
                    .password("")
                    .firstName(businessType.name())
                    .lastName("Business")
                    .phone("+99457" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                    .role(Role.DEALER)
                    .build());
            createdUserIds.add(businessUser.getId());
            Dealer dealer = dealerRepository.save(Dealer.builder()
                    .companyName(businessType + " Inquiry Business")
                    .businessType(businessType)
                    .user(businessUser)
                    .build());
            Car car = newDealerListing(dealer);
            User buyer = newUser("buyer-" + businessType);
            User stranger = newUser("stranger-" + businessType);

            Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam", buyer);
            Inquiry reply = inquiryService.postMessage(thread.getId(), "Buyurun", businessUser);

            assertEquals(InquirySender.SELLER, reply.getLastSender());
            assertEquals(thread.getId(),
                    inquiryService.getThreadForParticipant(thread.getId(), businessUser).getId());
            ApiException error = assertThrows(ApiException.class,
                    () -> inquiryService.postMessage(thread.getId(), "Unauthorized", stranger));
            assertEquals(ErrorCode.AUTH_FORBIDDEN, error.getErrorCode());
        }
    }
}
