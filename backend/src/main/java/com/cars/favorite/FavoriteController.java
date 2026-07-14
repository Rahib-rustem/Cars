package com.cars.favorite;

import com.cars.car.CarResponse;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FavoriteController {

    private final FavoriteService favoriteService;

    @GetMapping("/account/favorites")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<CarResponse>> listFavorites(
            @AuthenticationPrincipal User user,
            @PageableDefault(size = 12, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(favoriteService.getFavorites(user, pageable));
    }

    @GetMapping("/account/favorites/ids")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<Long>> favoriteIds(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(favoriteService.getFavoriteCarIds(user.getId()));
    }

    @GetMapping("/cars/{carId}/favorites/status")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<FavoriteStatusResponse> status(
            @PathVariable Long carId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(favoriteService.getStatus(user.getId(), carId));
    }

    @PostMapping("/cars/{carId}/favorites")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<FavoriteStatusResponse> add(
            @PathVariable Long carId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(favoriteService.addFavorite(user, carId));
    }

    @DeleteMapping("/cars/{carId}/favorites")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<FavoriteStatusResponse> remove(
            @PathVariable Long carId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(favoriteService.removeFavorite(user, carId));
    }
}
