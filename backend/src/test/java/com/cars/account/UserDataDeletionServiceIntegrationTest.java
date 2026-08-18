package com.cars.account;

import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryRepository;
import com.cars.inquiry.InquiryService;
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
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Covers {@link UserDataDeletionService#purgeUserData} against a live database — specifically
 * the case flagged as unclear in docs/MASTER.md TODO-20: does purging a SELLER's account also
 * remove inquiry threads on their listings (as opposed to only threads where they were the
 * BUYER, which {@code InquiryRepository#deleteByBuyerId} explicitly handles)?
 *
 * It does — but implicitly, not via an explicit seller-side delete call: every car the user
 * owns is purged via {@code CarService#purgeListing} (deletes the {@code cars} row), and
 * {@code inquiries.car_id} is {@code REFERENCES cars(id) ON DELETE CASCADE} (V1__init_schema.sql),
 * so the DB removes every inquiry on that car regardless of who the buyer was. This test pins
 * that behavior down so a future change to purgeListing (e.g. switching to a soft delete) can't
 * silently reopen the gap the TODO was unsure about.
 */
@SpringBootTest
class UserDataDeletionServiceIntegrationTest {

    @Autowired private UserDataDeletionService userDataDeletionService;
    @Autowired private UserRepository userRepository;
    @Autowired private CarService carService;
    @Autowired private InquiryService inquiryService;
    @Autowired private InquiryRepository inquiryRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM inquiries WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newUser(Role role) {
        User user = userRepository.save(User.builder()
                .email("deletion-test-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Deletion")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(role)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private CarResponse newCar(User seller) {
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
        request.setContactName("Deletion Tester");
        request.setContactPhone("+994511234567");
        return carService.createCar(request, seller.getId());
    }

    @Test
    void purgeUserData_asSeller_alsoRemovesInquiryThreadsOnOwnListings() {
        User seller = newUser(Role.BUYER);
        User buyer = newUser(Role.BUYER);
        CarResponse car = newCar(seller);

        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Salam, hələ satılırmı?", buyer);
        assertTrue(inquiryRepository.findByCarIdAndBuyerId(car.getId(), buyer.getId()).isPresent(),
                "sanity check: the thread must exist before purge");

        User freshSeller = userRepository.findById(seller.getId()).orElseThrow();
        userDataDeletionService.purgeUserData(freshSeller);

        assertFalse(inquiryRepository.findById(thread.getId()).isPresent(),
                "inquiry thread on the deleted seller's listing must be gone, not orphaned");
        assertFalse(inquiryRepository.findByCarIdAndBuyerId(car.getId(), buyer.getId()).isPresent());

        // The buyer account itself is untouched — only the seller and their data were purged.
        assertTrue(userRepository.findById(buyer.getId()).isPresent());
    }

    @Test
    void purgeUserData_asBuyer_removesTheirSentInquiries() {
        User seller = newUser(Role.BUYER);
        User buyer = newUser(Role.BUYER);
        CarResponse car = newCar(seller);

        Inquiry thread = inquiryService.postAsBuyer(car.getId(), "Qiyməti son nə qədərdir?", buyer);

        User freshBuyer = userRepository.findById(buyer.getId()).orElseThrow();
        userDataDeletionService.purgeUserData(freshBuyer);

        assertFalse(inquiryRepository.findById(thread.getId()).isPresent(),
                "a thread the deleted user sent as buyer must be gone");

        // The seller's listing survives — only the buyer's own data was purged.
        assertEquals(1, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM cars WHERE id = ?", Integer.class, car.getId()));
    }

    @Test
    void purgeUserData_deletesTheUserRowItself() {
        User seller = newUser(Role.BUYER);

        userDataDeletionService.purgeUserData(userRepository.findById(seller.getId()).orElseThrow());

        assertFalse(userRepository.findById(seller.getId()).isPresent());
    }
}
