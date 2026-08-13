package com.cars.mobile;

import com.cars.car.CarRepository;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
@RequiredArgsConstructor
public class MobileListingSubmissionService {

    private final CarService carService;
    private final CarRepository carRepository;
    private final TransactionTemplate transactions;

    public CarResponse create(CreateCarRequest request, Long userId, String submissionKey) {
        try {
            return transactions.execute(status ->
                    carService.createCar(request, userId, submissionKey));
        } catch (DataIntegrityViolationException duplicate) {
            CarResponse existing = transactions.execute(status -> carRepository
                    .findByMobileSubmissionUserIdAndMobileSubmissionKey(userId, submissionKey)
                    .map(CarResponse::from)
                    .orElse(null));
            if (existing != null) {
                return existing;
            }
            throw duplicate;
        }
    }
}
