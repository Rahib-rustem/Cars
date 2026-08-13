package com.cars.mobile;

import com.cars.favorite.FavoriteService;
import com.cars.favorite.FavoriteStatusResponse;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/mobile/v1/favorites")
@RequiredArgsConstructor
public class MobileFavoritesController {

    private static final int MAX_PAGE_SIZE = 50;

    private final FavoriteService favoriteService;

    @GetMapping("/ids")
    public ResponseEntity<List<Long>> ids(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(favoriteService.getFavoriteCarIds(user.getId()));
    }

    @GetMapping
    public ResponseEntity<MobileCatalogPageResponse> favorites(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        var pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Order.desc("createdAt")));
        return ResponseEntity.ok(MobileCatalogPageResponse.from(favoriteService.getFavorites(user, pageable)));
    }

    @PutMapping("/{listingId}")
    public ResponseEntity<FavoriteStatusResponse> add(
            @PathVariable Long listingId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(favoriteService.addFavorite(user, listingId));
    }

    @DeleteMapping("/{listingId}")
    public ResponseEntity<FavoriteStatusResponse> remove(
            @PathVariable Long listingId,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(favoriteService.removeFavorite(user, listingId));
    }
}
