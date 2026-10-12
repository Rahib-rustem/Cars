package com.cars.media;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.dealer.BusinessApplication;
import com.cars.dealer.BusinessApplicationRepository;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBrandAuthorization;
import com.cars.dealer.DealerBrandAuthorizationRepository;
import com.cars.dealer.DealerRepository;
import com.cars.dealer.DealerVerificationRepository;
import com.cars.dealer.DealerVerificationRequest;
import com.cars.dealer.SalonProfileData;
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

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Exhaustive coverage for every table/column OrphanedMediaCleanupJob trusts before deleting a
 * file — missing even one of these would make that job delete something still in active use.
 * Every field MediaReferenceChecker's research pass found gets its own test here, including the
 * easy-to-miss one: a dealer's unapproved pending-draft profile (jsonb, not mirrored into the
 * published logoUrl/coverPhotoUrl columns until an admin approves it).
 */
@SpringBootTest
class MediaReferenceCheckerTest {

    @Autowired private MediaReferenceChecker checker;
    @Autowired private CarRepository carRepository;
    @Autowired private CarMediaRepository carMediaRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private BusinessApplicationRepository businessApplicationRepository;
    @Autowired private DealerVerificationRepository dealerVerificationRepository;
    @Autowired private DealerBrandAuthorizationRepository dealerBrandAuthorizationRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();
    private final List<Long> createdCarIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long carId : createdCarIds) {
            jdbcTemplate.update("DELETE FROM car_media WHERE car_id = ?", carId);
            jdbcTemplate.update("DELETE FROM cars WHERE id = ?", carId);
        }
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)",
                    userId);
            jdbcTemplate.update(
                    "DELETE FROM dealer_verification_requests WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)",
                    userId);
            jdbcTemplate.update("DELETE FROM business_applications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdCarIds.clear();
        createdUserIds.clear();
    }

    private String key() {
        return "900000/photos/" + System.nanoTime() + "-" + ThreadLocalRandom.current().nextInt(99999) + ".jpg";
    }

    private String urlFor(String key) {
        return "http://localhost:8080/media/files/" + key;
    }

    private User newUser(String label) {
        User user = userRepository.save(User.builder()
                .email("mref-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Test")
                .lastName(label)
                .phone("+99450" + (2000000 + ThreadLocalRandom.current().nextInt(7000000)))
                .role(Role.DEALER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Dealer newDealer(User user) {
        return Dealer.builder().companyName("Co " + user.getId()).user(user).build();
    }

    private Car newCar() {
        Car car = carRepository.save(Car.builder()
                .make("Toyota").model("Corolla").year(2020)
                .price(BigDecimal.valueOf(10000)).mileage(1000)
                .fuelType(FuelType.GASOLINE).transmission(Transmission.MANUAL)
                .condition(CarCondition.USED).color("Ağ")
                .status(CarStatus.ACTIVE)
                .isOfficial(false).hasShowroom(false).vinVerified(false)
                .availableByOrder(false).creditAvailable(false).barterPossible(false)
                .hasHit(false).painted(false).forParts(false)
                .build());
        createdCarIds.add(car.getId());
        return car;
    }

    @Test
    void unreferencedKey_returnsFalse() {
        assertFalse(checker.isReferenced(key()));
    }

    @Test
    void carMediaUrl_isReferenced() {
        Car car = newCar();
        String key = key();
        carMediaRepository.save(CarMedia.builder()
                .url(urlFor(key)).s3Key(key).mediaType(MediaType.IMAGE)
                .car(car).build());
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void carMediaVideoUrl_isReferenced() {
        Car car = newCar();
        String key = "900000/videos/" + System.nanoTime() + ".mp4";
        carMediaRepository.save(CarMedia.builder()
                .url(urlFor(key)).s3Key(key).mediaType(MediaType.VIDEO)
                .car(car).build());
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void dealerLogoUrl_isReferenced() {
        User user = newUser("logo");
        String key = key();
        Dealer dealer = newDealer(user);
        dealer.setLogoUrl(urlFor(key));
        dealerRepository.save(dealer);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void dealerCoverPhotoUrl_singleColumn_isReferenced() {
        User user = newUser("cover-single");
        String key = key();
        Dealer dealer = newDealer(user);
        dealer.setCoverPhotoUrl(urlFor(key));
        dealerRepository.save(dealer);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void dealerCoverPhotoUrls_jsonbList_isReferenced() {
        User user = newUser("cover-list");
        String key = key();
        Dealer dealer = newDealer(user);
        dealer.setCoverPhotoUrls(List.of("http://localhost:8080/media/files/other/photos/a.jpg", urlFor(key)));
        dealerRepository.save(dealer);
        assertTrue(checker.isReferenced(key));
    }

    /**
     * The case the research pass specifically flagged as easy to miss: an unapproved draft
     * profile edit's logo lives ONLY in this jsonb blob until an admin approves it — it is never
     * mirrored into Dealer.logoUrl until then. A cleanup job that only checked the published
     * columns would delete a dealer's in-flight pending logo out from under them.
     */
    @Test
    void dealerPendingProfileDraftLogo_jsonb_isReferenced() {
        User user = newUser("pending-logo");
        String key = key();
        Dealer dealer = newDealer(user);
        dealer.setPendingProfile(SalonProfileData.builder().logoUrl(urlFor(key)).build());
        dealerRepository.save(dealer);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void dealerPendingProfileDraftCoverPhotoUrls_jsonb_isReferenced() {
        User user = newUser("pending-cover");
        String key = key();
        Dealer dealer = newDealer(user);
        dealer.setPendingProfile(SalonProfileData.builder()
                .coverPhotoUrls(List.of(urlFor(key)))
                .build());
        dealerRepository.save(dealer);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void dealerPendingProfileDraftDocuments_jsonb_isReferenced() {
        User user = newUser("pending-docs");
        String key = "900000/documents/" + System.nanoTime() + ".pdf";
        Dealer dealer = newDealer(user);
        dealer.setPendingProfile(SalonProfileData.builder()
                .documents(List.of(urlFor(key)))
                .build());
        dealerRepository.save(dealer);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void businessApplicationLogoUrl_isReferenced() {
        User user = newUser("ba-logo");
        String key = key();
        BusinessApplication app = new BusinessApplication();
        app.setUser(user);
        app.setCompanyName("Co");
        app.setMakes(List.of());
        app.setDocuments(List.of());
        app.setLogoUrl(urlFor(key));
        businessApplicationRepository.save(app);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void businessApplicationCoverPhotoUrls_jsonb_isReferenced() {
        User user = newUser("ba-cover");
        String key = key();
        BusinessApplication app = new BusinessApplication();
        app.setUser(user);
        app.setCompanyName("Co");
        app.setMakes(List.of());
        app.setDocuments(List.of());
        app.setCoverPhotoUrls(List.of(urlFor(key)));
        businessApplicationRepository.save(app);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void businessApplicationDocuments_jsonb_isReferenced() {
        User user = newUser("ba-docs");
        String key = "900000/documents/" + System.nanoTime() + ".pdf";
        BusinessApplication app = new BusinessApplication();
        app.setUser(user);
        app.setCompanyName("Co");
        app.setMakes(List.of());
        app.setDocuments(List.of(urlFor(key)));
        businessApplicationRepository.save(app);
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void dealerVerificationRequestDocuments_jsonb_isReferenced() {
        User user = newUser("verify-docs");
        Dealer dealer = dealerRepository.save(newDealer(user));
        String key = "900000/documents/" + System.nanoTime() + ".pdf";
        dealerVerificationRepository.save(DealerVerificationRequest.builder()
                .dealer(dealer)
                .documents(List.of(urlFor(key)))
                .build());
        assertTrue(checker.isReferenced(key));
    }

    @Test
    void dealerBrandAuthorizationDocuments_textColumn_isReferenced() {
        User user = newUser("brand-docs");
        Dealer dealer = dealerRepository.save(newDealer(user));
        String key = "900000/documents/" + System.nanoTime() + ".pdf";
        DealerBrandAuthorization auth = new DealerBrandAuthorization();
        auth.setDealer(dealer);
        auth.setMake("Toyota");
        auth.setDocuments(urlFor(key) + "\nhttp://localhost:8080/media/files/other/documents/b.pdf");
        dealerBrandAuthorizationRepository.save(auth);
        assertTrue(checker.isReferenced(key));
    }

    /** A referenced row for a DIFFERENT key must not make an unrelated key look referenced. */
    @Test
    void referencedRowForDifferentKey_doesNotMatchUnrelatedKey() {
        User user = newUser("isolation");
        Dealer dealer = newDealer(user);
        dealer.setLogoUrl(urlFor(key()));
        dealerRepository.save(dealer);
        assertFalse(checker.isReferenced(key()));
    }
}
