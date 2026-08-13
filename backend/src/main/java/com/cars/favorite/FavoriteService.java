package com.cars.favorite;

import com.cars.car.CarRepository;
import com.cars.car.CarResponse;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FavoriteService {

    public static final int MAX_FAVORITES = 50;

    private final FavoriteRepository favoriteRepository;
    private final CarRepository carRepository;

    @Transactional(readOnly = true)
    public List<Long> getFavoriteCarIds(Long userId) {
        if (userId == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        return favoriteRepository.findCarIdsByUserId(userId);
    }

    @Transactional(readOnly = true)
    public Page<CarResponse> getFavorites(User user, Pageable pageable) {
        requireUser(user);
        return favoriteRepository.findByUserId(user.getId(), pageable)
                .map(f -> CarResponse.from(f.getCar()).maskContactPhones());
    }

    @Transactional(readOnly = true)
    public FavoriteStatusResponse getStatus(Long userId, Long carId) {
        return FavoriteStatusResponse.builder()
                .favorited(favoriteRepository.existsByUserIdAndCarId(userId, carId))
                .build();
    }

    @Transactional
    public FavoriteStatusResponse addFavorite(User user, Long carId) {
        requireUser(user);

        var car = carRepository.findById(carId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));

        if (favoriteRepository.existsByUserIdAndCarId(user.getId(), carId)) {
            return FavoriteStatusResponse.builder().favorited(true).build();
        }

        if (favoriteRepository.countByUserId(user.getId()) >= MAX_FAVORITES) {
            throw ApiErrors.conflict(ErrorCode.FAVORITES_LIMIT_REACHED);
        }

        favoriteRepository.save(Favorite.builder()
                .user(user)
                .car(car)
                .build());

        return FavoriteStatusResponse.builder().favorited(true).build();
    }

    @Transactional
    public FavoriteStatusResponse removeFavorite(User user, Long carId) {
        requireUser(user);

        if (favoriteRepository.existsByUserIdAndCarId(user.getId(), carId)) {
            favoriteRepository.deleteByUserIdAndCarId(user.getId(), carId);
        }
        return FavoriteStatusResponse.builder().favorited(false).build();
    }

    private static void requireUser(User user) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
    }
}
