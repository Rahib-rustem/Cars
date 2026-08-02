package com.cars.report;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ListingReportService {

    private final ListingReportRepository listingReportRepository;
    private final CarRepository carRepository;

    @Transactional
    public void report(Long carId, String message, User reporter) {
        Car car = carRepository.findById(carId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));

        ListingReport report = ListingReport.builder()
                .car(car)
                .reporter(reporter)
                .message(message.trim())
                .build();
        listingReportRepository.save(report);
    }
}
