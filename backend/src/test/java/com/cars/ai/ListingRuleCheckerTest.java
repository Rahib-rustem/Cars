package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.MediaType;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ListingRuleCheckerTest {

    private final CarMediaRepository mediaRepository = mock(CarMediaRepository.class);
    private final ListingRuleChecker checker = new ListingRuleChecker(mediaRepository);

    @Test
    void rejectsFewerThanThreePhotos() {
        Car car = validBaseCar(2);
        ListingRuleChecker.RuleResult result = checker.check(car);
        assertFalse(result.ok());
        assertTrue(result.codes().contains("MIN_IMAGES"));
    }

    @Test
    void rejectsPhoneInDescription() {
        Car car = validBaseCar(3);
        car.setDescription("Əlaqə: +994501234567");
        ListingRuleChecker.RuleResult result = checker.check(car);
        assertFalse(result.ok());
        assertTrue(result.codes().contains("DESCRIPTION_CONTACT"));
    }

    @Test
    void rejectsDepositPriceLanguage() {
        Car car = validBaseCar(3);
        car.setDescription("Qiymət ilkin ödənişdir, qalanı kreditlə");
        ListingRuleChecker.RuleResult result = checker.check(car);
        assertFalse(result.ok());
        assertTrue(result.codes().contains("PRICE_DEPOSIT"));
    }

    @Test
    void byOrderListingWithoutCity_isAccepted_theCarIsAbroad() {
        // the form sends no city for a by-order car (2026-11-04); before 2026-11-14 this rule
        // auto-rejected every by-order listing with LOCATION_REQUIRED
        Car car = validBaseCar(7);
        car.setAvailableByOrder(true);
        car.setLocation(null);
        ListingRuleChecker.RuleResult result = checker.check(car);
        assertTrue(result.ok(), result.messageAz());
    }

    @Test
    void inStockListingWithoutCity_isStillRejected() {
        Car car = validBaseCar(3);
        car.setLocation("  ");
        ListingRuleChecker.RuleResult result = checker.check(car);
        assertFalse(result.ok());
        assertTrue(result.codes().contains("LOCATION_REQUIRED"));
    }

    @Test
    void acceptsCompliantListing() {
        Car car = validBaseCar(3);
        car.setDescription("Vəziyyəti yaxşıdır, bir sahibi olub.");
        ListingRuleChecker.RuleResult result = checker.check(car);
        assertTrue(result.ok(), result.messageAz());
    }

    @Test
    void rejectsRepeatedImageUrlWithoutCallingAi() {
        Car car = validBaseCar(3);
        car.getMedia().get(2).setUrl(car.getMedia().getFirst().getUrl());

        ListingRuleChecker.RuleResult result = checker.check(car);

        assertFalse(result.ok());
        assertTrue(result.codes().contains("DUPLICATE_IMAGES"));
    }

    @Test
    void rejectsSystemWatermarkedUrlReusedByAnotherListing() {
        Car car = validBaseCar(3);
        car.setId(20L);
        Car originalCar = new Car();
        originalCar.setId(10L);
        CarMedia original = new CarMedia();
        original.setUrl(car.getMedia().getFirst().getUrl());
        original.setSystemWatermarked(true);
        original.setCar(originalCar);
        when(mediaRepository.findAllByUrlInAndSystemWatermarkedTrue(
                List.of(original.getUrl(), car.getMedia().get(1).getUrl(), car.getMedia().get(2).getUrl())))
                .thenReturn(List.of(original));

        ListingRuleChecker.RuleResult result = checker.check(car);

        assertFalse(result.ok());
        assertTrue(result.codes().contains("WATERMARK_REUSED"));
    }

    private static Car validBaseCar(int photoCount) {
        Car car = new Car();
        car.setMake("Toyota");
        car.setModel("Camry");
        car.setYear(2020);
        car.setPrice(new BigDecimal("25000"));
        car.setMileage(50000);
        car.setFuelType(FuelType.GASOLINE);
        car.setTransmission(Transmission.AUTOMATIC);
        car.setCondition(CarCondition.USED);
        car.setColor("Ağ");
        car.setLocation("Bakı");
        car.setContactPhone("+994501234567");
        List<CarMedia> media = new ArrayList<>();
        for (int i = 0; i < photoCount; i++) {
            CarMedia m = new CarMedia();
            m.setMediaType(MediaType.IMAGE);
            m.setUrl("https://example.com/" + i + ".jpg");
            media.add(m);
        }
        car.setMedia(media);
        return car;
    }
}
