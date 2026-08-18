package com.cars.favorite;

import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Full coverage for {@link FavoriteService} against a live database — previously zero automated
 * backend tests existed for this module (docs/MASTER.md TODO-16).
 */
@SpringBootTest
class FavoriteServiceIntegrationTest {

    @Autowired private FavoriteService favoriteService;
    @Autowired private FavoriteRepository favoriteRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private CarService carService;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();
    private final List<Long> createdCarIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM favorites WHERE user_id = ?", userId);
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM favorites WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdCarIds.clear();
        createdUserIds.clear();
    }

    private User newUser() {
        User user = userRepository.save(User.builder()
                .email("favtest-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Favorite")
                .lastName("Tester")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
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
        request.setContactName("Favorite Tester");
        request.setContactPhone("+994511234567");
        CarResponse created = carService.createCar(request, seller.getId());
        createdCarIds.add(created.getId());
        return created;
    }

    // ─── addFavorite ────────────────────────────────────────────────────────

    @Test
    void addFavorite_newCar_marksFavoritedAndPersists() {
        User user = newUser();
        User seller = newUser();
        CarResponse car = newCar(seller);

        FavoriteStatusResponse response = favoriteService.addFavorite(user, car.getId());

        assertTrue(response.isFavorited());
        assertTrue(favoriteRepository.existsByUserIdAndCarId(user.getId(), car.getId()));
    }

    @Test
    void addFavorite_sameCarTwice_isIdempotent_noDuplicateRow() {
        User user = newUser();
        User seller = newUser();
        CarResponse car = newCar(seller);

        favoriteService.addFavorite(user, car.getId());
        FavoriteStatusResponse second = favoriteService.addFavorite(user, car.getId());

        assertTrue(second.isFavorited());
        assertEquals(1, favoriteRepository.countByUserId(user.getId()));
    }

    @Test
    void addFavorite_nonExistentCar_throwsNotFound() {
        User user = newUser();

        ApiException ex = assertThrows(ApiException.class, () -> favoriteService.addFavorite(user, -1L));

        assertEquals(ErrorCode.CAR_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void addFavorite_nullUser_throwsUnauthorized() {
        ApiException ex = assertThrows(ApiException.class, () -> favoriteService.addFavorite(null, 1L));

        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void addFavorite_atCap_throwsLimitReached() {
        // A fresh seller per car — ListingAbuseGuard caps how many listings one seller can
        // create per hour, which is unrelated to what this test is checking.
        User user = newUser();
        for (int i = 0; i < FavoriteService.MAX_FAVORITES; i++) {
            favoriteService.addFavorite(user, newCar(newUser()).getId());
        }
        CarResponse oneTooMany = newCar(newUser());

        ApiException ex = assertThrows(ApiException.class,
                () -> favoriteService.addFavorite(user, oneTooMany.getId()));

        assertEquals(ErrorCode.FAVORITES_LIMIT_REACHED, ex.getErrorCode());
        assertEquals(FavoriteService.MAX_FAVORITES, favoriteRepository.countByUserId(user.getId()));
    }

    // ─── removeFavorite ─────────────────────────────────────────────────────

    @Test
    void removeFavorite_existing_deletesAndReturnsUnfavorited() {
        User user = newUser();
        User seller = newUser();
        CarResponse car = newCar(seller);
        favoriteService.addFavorite(user, car.getId());

        FavoriteStatusResponse response = favoriteService.removeFavorite(user, car.getId());

        assertFalse(response.isFavorited());
        assertFalse(favoriteRepository.existsByUserIdAndCarId(user.getId(), car.getId()));
    }

    @Test
    void removeFavorite_notFavorited_isNoopReturnsUnfavorited() {
        User user = newUser();
        User seller = newUser();
        CarResponse car = newCar(seller);

        FavoriteStatusResponse response = favoriteService.removeFavorite(user, car.getId());

        assertFalse(response.isFavorited());
    }

    @Test
    void removeFavorite_nullUser_throwsUnauthorized() {
        ApiException ex = assertThrows(ApiException.class, () -> favoriteService.removeFavorite(null, 1L));

        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, ex.getErrorCode());
    }

    // ─── getStatus ──────────────────────────────────────────────────────────

    @Test
    void getStatus_favorited_true() {
        User user = newUser();
        User seller = newUser();
        CarResponse car = newCar(seller);
        favoriteService.addFavorite(user, car.getId());

        assertTrue(favoriteService.getStatus(user.getId(), car.getId()).isFavorited());
    }

    @Test
    void getStatus_notFavorited_false() {
        User user = newUser();
        User seller = newUser();
        CarResponse car = newCar(seller);

        assertFalse(favoriteService.getStatus(user.getId(), car.getId()).isFavorited());
    }

    // ─── getFavoriteCarIds ──────────────────────────────────────────────────

    @Test
    void getFavoriteCarIds_returnsOnlyThisUsersCars_mostRecentFirst() {
        User user = newUser();
        User other = newUser();
        User seller = newUser();
        CarResponse carA = newCar(seller);
        CarResponse carB = newCar(seller);
        CarResponse otherUsersCar = newCar(seller);

        favoriteService.addFavorite(user, carA.getId());
        favoriteService.addFavorite(user, carB.getId());
        favoriteService.addFavorite(other, otherUsersCar.getId());

        List<Long> ids = favoriteService.getFavoriteCarIds(user.getId());

        assertEquals(List.of(carB.getId(), carA.getId()), ids);
    }

    @Test
    void getFavoriteCarIds_nullUserId_throwsUnauthorized() {
        ApiException ex = assertThrows(ApiException.class, () -> favoriteService.getFavoriteCarIds(null));

        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, ex.getErrorCode());
    }

    // ─── getFavorites ───────────────────────────────────────────────────────

    @Test
    void getFavorites_returnsMaskedContactPhone_notRawValue() {
        User user = newUser();
        User seller = newUser();
        CarResponse car = newCar(seller);
        favoriteService.addFavorite(user, car.getId());

        Page<CarResponse> page = favoriteService.getFavorites(user, PageRequest.of(0, 12));

        assertEquals(1, page.getTotalElements());
        CarResponse favorited = page.getContent().get(0);
        assertEquals(car.getId(), favorited.getId());
        assertNotEquals("+994511234567", favorited.getContactPhone(),
                "favorites list must never leak the raw contact phone");
    }

    @Test
    void getFavorites_nullUser_throwsUnauthorized() {
        ApiException ex = assertThrows(ApiException.class,
                () -> favoriteService.getFavorites(null, PageRequest.of(0, 12)));

        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, ex.getErrorCode());
    }
}
