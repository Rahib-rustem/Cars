package com.cars.account;

import com.cars.car.CarRepository;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CarStatus;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final CarRepository carRepository;
    private final CarService carService;

    public AccountSummaryResponse getSummary(User user) {
        Long userId = user.getId();
        long active = carRepository.countByOwnerIdAndStatus(userId, CarStatus.ACTIVE);
        long pending = carRepository.countByOwnerIdAndStatus(userId, CarStatus.PENDING_REVIEW);
        long total = carRepository.countByOwnerId(userId);

        return AccountSummaryResponse.builder()
                .userId(userId)
                .phone(user.getPhone())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .role(user.getRole())
                .activeListings(active)
                .pendingListings(pending)
                .totalListings(total)
                .build();
    }

    public Page<CarResponse> getMyListings(Long userId, CarStatus status, Pageable pageable) {
        return carService.getOwnerCars(userId, status, pageable);
    }
}
