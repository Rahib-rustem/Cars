package com.cars.mobile;

import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CarStatus;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The mobile catalog endpoint used to hardcode every filter beyond
 * make/model/year/price to null and the detail response omitted doors,
 * seats, extras, condition badges (hasHit/painted/forParts/vinVerified),
 * credit/barter/availableByOrder, market and seller type — a mobile user
 * had a small fraction of web's actual filtering and detail-page content
 * even though CarSpecification/CarResponse always had this data. Covers
 * both against a live, real listing (not CarSpecificationTest's unit-level
 * predicate check, which already covers the filter logic itself).
 */
@SpringBootTest
@AutoConfigureMockMvc
class MobileCatalogControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private CarService carService;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newBuyer() {
        User user = userRepository.save(User.builder()
                .email("mobilecatalog-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Mobile")
                .lastName("Catalog")
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    /** An ACTIVE listing with every field the old mobile DTOs were dropping set to a
     * non-default value, so a field that's silently omitted from the response shows up
     * as a missing/null jsonPath instead of coincidentally matching a default. */
    private CarResponse activeRichCar(User seller) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        request.setPrice(BigDecimal.valueOf(20000 + ThreadLocalRandom.current().nextInt(10000)));
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        request.setColor("Qara");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Mobile Catalog Tester");
        request.setContactPhone("+994511234567");
        request.setDoors(4);
        request.setSeats(5);
        request.setDrivetrain("AWD");
        request.setExtras(List.of("Kondisioner", "Dəri salon"));
        request.setHasHit(true);
        request.setPainted(true);
        request.setForParts(false);
        request.setCreditAvailable(true);
        request.setBarterPossible(true);

        CarResponse created = carService.createCar(request, seller.getId());
        return carService.updateStatus(created.getId(), CarStatus.ACTIVE);
    }

    @Test
    void detail_exposesFieldsThePreviousMobileDtoDropped() throws Exception {
        CarResponse car = activeRichCar(newBuyer());

        mockMvc.perform(get("/api/mobile/v1/catalog/listings/{id}", car.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.doors").value(4))
                .andExpect(jsonPath("$.seats").value(5))
                .andExpect(jsonPath("$.drivetrain").value("AWD"))
                .andExpect(jsonPath("$.extras", org.hamcrest.Matchers.hasItem("Kondisioner")))
                .andExpect(jsonPath("$.hasHit").value(true))
                .andExpect(jsonPath("$.painted").value(true))
                .andExpect(jsonPath("$.forParts").value(false))
                .andExpect(jsonPath("$.creditAvailable").value(true))
                .andExpect(jsonPath("$.barterPossible").value(true))
                .andExpect(jsonPath("$.sellerType").value("private"))
                .andExpect(jsonPath("$.condition").value("USED"))
                .andExpect(jsonPath("$.viewCount").exists())
                .andExpect(jsonPath("$.createdAt").exists());
    }

    /** The list endpoint's DTO used to drop forParts entirely — a mobile catalog card had
     * no way to show the "Qəzalı" badge web shows on every card, even though CarResponse
     * always carried the field (already exposed on the single-listing detail endpoint
     * above). availableByOrder's mapping is covered at the unit level instead
     * (MobileCatalogListingResponseTest) since exercising it here would depend on the
     * order-listings feature flag, which getCars() forces to false regardless of the
     * listing's real value whenever the flag is off — unrelated to what this DTO does. */
    private int viewCount(Long carId) {
        return jdbcTemplate.queryForObject("SELECT view_count FROM cars WHERE id = ?", Integer.class, carId);
    }

    /** 2026-10-24: opening a listing in the app never reached the dealer's view statistics — only
     * the web page's beacon counted. Same rule now: anonymous, once per (IP, listing) in the window,
     * and the window is SHARED with the web beacon, so the same visitor isn't counted twice. */
    @Test
    void view_countsLikeTheWebBeacon_oncePerIpAndListing_sharedWithWeb() throws Exception {
        var car = activeRichCar(newBuyer());
        int before = viewCount(car.getId());

        mockMvc.perform(post("/api/mobile/v1/catalog/listings/{id}/view", car.getId())
                        .with(r -> { r.setRemoteAddr("10.20.30.41"); return r; }))
                .andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertEquals(before + 1, viewCount(car.getId()));

        // same IP again in the app → not counted twice
        mockMvc.perform(post("/api/mobile/v1/catalog/listings/{id}/view", car.getId())
                        .with(r -> { r.setRemoteAddr("10.20.30.41"); return r; }))
                .andExpect(status().isNoContent());
        // same IP on the web page → the window is shared, still one view
        mockMvc.perform(post("/api/cars/{id}/view", car.getId())
                        .with(r -> { r.setRemoteAddr("10.20.30.41"); return r; }))
                .andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertEquals(before + 1, viewCount(car.getId()));

        // another visitor → counted
        mockMvc.perform(post("/api/mobile/v1/catalog/listings/{id}/view", car.getId())
                        .with(r -> { r.setRemoteAddr("10.20.30.42"); return r; }))
                .andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertEquals(before + 2, viewCount(car.getId()));
    }

    @Test
    void view_ofAListingThatIsNotPublic_isNotCounted() throws Exception {
        var seller = newBuyer();
        var car = activeRichCar(seller);
        carService.updateStatus(car.getId(), com.cars.car.CarStatus.PENDING_REVIEW);
        int before = viewCount(car.getId());
        mockMvc.perform(post("/api/mobile/v1/catalog/listings/{id}/view", car.getId())
                        .with(r -> { r.setRemoteAddr("10.20.30.43"); return r; }))
                .andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertEquals(before, viewCount(car.getId()));
    }

    @Test
    void config_exposesRuntimeProductFlags() throws Exception {
        mockMvc.perform(get("/api/mobile/v1/catalog/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderListingsEnabled").isBoolean())
                .andExpect(jsonPath("$.showroomProgramEnabled").value(true));
    }

    @Test
    void listings_exposeFuelTypeAndTransmissionOnCardDto() throws Exception {
        User seller = newBuyer();
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2020);
        request.setPrice(BigDecimal.valueOf(25000));
        request.setMileage(50000);
        request.setColor("Qara");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Mobile Catalog Tester");
        request.setContactPhone("+994511234569");
        request.setCreditAvailable(true);
        request.setBarterPossible(true);
        CarResponse car = carService.updateStatus(
                carService.createCar(request, seller.getId()).getId(), CarStatus.ACTIVE);

        mockMvc.perform(get("/api/mobile/v1/catalog/listings")
                        .param("id", String.valueOf(car.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].fuelType").value("GASOLINE"))
                .andExpect(jsonPath("$.items[0].transmission").value("AUTOMATIC"))
                .andExpect(jsonPath("$.items[0].creditAvailable").value(true))
                .andExpect(jsonPath("$.items[0].barterPossible").value(true));
    }

    @Test
    void listings_exposeForPartsBadgeField() throws Exception {
        User seller = newBuyer();
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2020);
        request.setPrice(BigDecimal.valueOf(25000));
        request.setMileage(50000);
        request.setColor("Qara");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Mobile Catalog Tester");
        request.setContactPhone("+994511234568");
        request.setForParts(true);
        CarResponse car = carService.updateStatus(
                carService.createCar(request, seller.getId()).getId(), CarStatus.ACTIVE);

        mockMvc.perform(get("/api/mobile/v1/catalog/listings")
                        .param("id", String.valueOf(car.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].forParts").value(true));
    }

    @Test
    void listings_filtersByDoorsHasHitAndTransmission() throws Exception {
        User seller = newBuyer();
        CarResponse car = activeRichCar(seller);

        mockMvc.perform(get("/api/mobile/v1/catalog/listings")
                        .param("id", String.valueOf(car.getId()))
                        .param("doors", "4")
                        .param("hasHit", "true")
                        .param("transmission", "AUTOMATIC"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(car.getId().intValue()));

        // A door count that doesn't match must exclude it, proving the param is actually
        // wired to the query and not just accepted-and-ignored.
        mockMvc.perform(get("/api/mobile/v1/catalog/listings")
                        .param("id", String.valueOf(car.getId()))
                        .param("doors", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    void listings_sortByPriceAscending() throws Exception {
        User seller = newBuyer();
        CarResponse cheap = activeRichCar(seller);
        CarResponse expensive = carService.updateStatus(
                carService.createCar(pricedRequest(BigDecimal.valueOf(cheap.getPrice().longValue() + 5000)), seller.getId())
                        .getId(),
                CarStatus.ACTIVE);

        mockMvc.perform(get("/api/mobile/v1/catalog/listings")
                        .param("make", "Toyota")
                        .param("model", "Camry")
                        .param("sort", "price,asc")
                        .param("size", "50"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].price")
                        .value(org.hamcrest.Matchers.lessThanOrEqualTo(expensive.getPrice().doubleValue())));
    }

    private CreateCarRequest pricedRequest(BigDecimal price) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Toyota");
        request.setModel("Camry");
        request.setYear(2015 + ThreadLocalRandom.current().nextInt(10));
        request.setPrice(price);
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 200000));
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.MANUAL);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Mobile Catalog Tester");
        request.setContactPhone("+994511234567");
        return request;
    }
}
