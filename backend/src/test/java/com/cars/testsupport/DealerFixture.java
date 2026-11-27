package com.cars.testsupport;

import com.cars.auth.JwtUtil;
import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerRepository;
import com.cars.dealer.SalonStatus;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import jakarta.servlet.http.Cookie;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Real rows for dealer-feature HTTP tests: users, a live salon, its listings, buyers — and a
 * {@link #cleanUp()} that removes every row it (and the code under test) created for them.
 * Not a Spring bean; build one per test class from autowired repositories.
 */
public class DealerFixture {

    private final UserRepository users;
    private final DealerRepository dealers;
    private final CarRepository cars;
    private final JdbcTemplate jdbc;
    private final JwtUtil jwt;
    private final List<Long> userIds = new ArrayList<>();

    public DealerFixture(UserRepository users, DealerRepository dealers, CarRepository cars,
                         JdbcTemplate jdbc, JwtUtil jwt) {
        this.users = users;
        this.dealers = dealers;
        this.cars = cars;
        this.jdbc = jdbc;
        this.jwt = jwt;
    }

    public User user(Role role, String label) {
        User user = users.save(User.builder()
                .email("dealerfx-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName(label)
                .lastName("Fixture")
                // a real code (50): 58 is not issued, and a salon's phone becomes its listings'
                // contact number (ValidationPatterns.AZ_CONTACT_PHONE, 2026-11-26)
                .phone("+99450" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(role)
                .enabled(true)
                .build());
        userIds.add(user.getId());
        return user;
    }

    /** A DEALER user with an active salon. */
    public Dealer dealer(String label) {
        User owner = user(Role.DEALER, label);
        return dealers.save(Dealer.builder()
                .companyName(label + " Motors")
                .slug(label.toLowerCase() + "-motors-" + owner.getId())
                .user(owner)
                .phone(owner.getPhone())
                .city("Bakı")
                .salonStatus(SalonStatus.ACTIVE)
                .build());
    }

    public Car listing(Dealer dealer, CarStatus status) {
        return cars.save(Car.builder()
                .make("Kia").model("Sportage").year(2021)
                .price(BigDecimal.valueOf(32500)).mileage(40000).color("Ağ")
                .fuelType(FuelType.GASOLINE).transmission(Transmission.AUTOMATIC)
                .condition(CarCondition.USED).location("Bakı")
                .contactPhone(dealer.getPhone())
                .dealer(dealer)
                .status(status)
                .isOfficial(false).hasShowroom(false).vinVerified(false)
                .availableByOrder(false).creditAvailable(false).barterPossible(false)
                .hasHit(false).painted(false).forParts(false)
                .build());
    }

    /** Cookie carrying a real access JWT for the user, as the web client sends it. */
    public Cookie session(User user) {
        String token = jwt.generateToken(org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail()).password("{noop}")
                .authorities("ROLE_" + user.getRole().name()).build(), user.getId());
        return new Cookie("ACCESS_TOKEN", token);
    }

    /** Bearer header value for the mobile API. */
    public String bearer(User user) {
        return "Bearer " + jwt.generateToken(org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail()).password("{noop}")
                .authorities("ROLE_" + user.getRole().name()).build(), user.getId());
    }

    public void cleanUp() {
        for (Long userId : userIds) {
            String carsOfUser = "SELECT id FROM cars WHERE owner_id = ? OR dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)";
            jdbc.update("DELETE FROM inquiry_messages WHERE inquiry_id IN (SELECT id FROM inquiries WHERE buyer_id = ? OR car_id IN (" + carsOfUser + "))", userId, userId, userId);
            jdbc.update("DELETE FROM inquiries WHERE buyer_id = ? OR car_id IN (" + carsOfUser + ")", userId, userId, userId);
            jdbc.update("DELETE FROM favorites WHERE user_id = ? OR car_id IN (" + carsOfUser + ")", userId, userId, userId);
            jdbc.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbc.update("DELETE FROM dealer_operators WHERE user_id = ? OR dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId, userId);
            jdbc.update("DELETE FROM dealer_invitations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbc.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
            jdbc.update("DELETE FROM cars WHERE owner_id = ? OR dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId, userId);
        }
        for (Long userId : userIds) {
            jdbc.update("DELETE FROM dealers WHERE user_id = ?", userId);
        }
        for (Long userId : userIds) {
            jdbc.update("DELETE FROM users WHERE id = ?", userId);
        }
        userIds.clear();
    }
}
