package com.cars.dashboard;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CarStatus;
import com.cars.common.ApiErrors;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

/**
 * Bulk actions on the dealer's listings. Each listing goes through the same single-listing method
 * the "…" menu uses (ownership, status rules, bump cooldown, re-review after a price change), each
 * in its own transaction — so the bulk path never has rules of its own and a failure stays local.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BulkListingService {

    public static final int MAX_IDS = 100;

    private final CarService carService;
    private final CarRepository carRepository;
    private final com.cars.dealer.DealerAccessService dealerAccessService;

    public BulkListingResponse apply(Long userId, BulkListingRequest request) {
        // Bulk actions are a manager's tool — STAFF works listing by listing (team permissions).
        dealerAccessService.require(userId, com.cars.dealer.DealerPermission.MANAGE);
        List<Long> ids = new ArrayList<>(new LinkedHashSet<>(request.ids()));
        if (ids.size() > MAX_IDS) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_BULK_TOO_MANY);
        }
        if (request.action() == BulkListingRequest.Action.CHANGE_PRICE && request.price() == null) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_BULK_PRICE_INVALID);
        }
        List<BulkListingResponse.BulkListingItem> results = new ArrayList<>();
        int ok = 0;
        for (Long id : ids) {
            try {
                BigDecimal newPrice = applyOne(userId, id, request);
                results.add(new BulkListingResponse.BulkListingItem(id, true, null, null, newPrice));
                ok++;
            } catch (ApiException e) {
                results.add(new BulkListingResponse.BulkListingItem(id, false, e.getErrorCode().getCode(),
                        e.getParams() == null || e.getParams().isEmpty() ? null : e.getParams(), null));
            } catch (RuntimeException e) {
                log.warn("Bulk {} failed for listing {} (user {})", request.action(), id, userId, e);
                results.add(new BulkListingResponse.BulkListingItem(id, false, ErrorCode.INTERNAL_ERROR.getCode(), null, null));
            }
        }
        return new BulkListingResponse(ok, ids.size() - ok, results);
    }

    private BigDecimal applyOne(Long userId, Long id, BulkListingRequest request) {
        switch (request.action()) {
            case MARK_SOLD -> {
                Car car = owned(userId, id);
                // Same as the single-listing "…" menu: a live or an expired listing can be marked sold.
                if (car.getStatus() != CarStatus.ACTIVE && car.getStatus() != CarStatus.EXPIRED) {
                    throw ApiErrors.badRequest(ErrorCode.LISTING_BULK_NOT_APPLICABLE);
                }
                carService.markAsSold(id, userId);
                return null;
            }
            case BUMP -> {
                Car car = owned(userId, id);
                // bumpListing answers "not owned" for a wrong status; say what is actually wrong.
                if (car.getStatus() != CarStatus.ACTIVE && car.getStatus() != CarStatus.EXPIRED) {
                    throw ApiErrors.badRequest(ErrorCode.LISTING_BULK_NOT_APPLICABLE);
                }
                carService.bumpListing(id, userId);
                return null;
            }
            case DELETE -> {
                carService.deleteCar(id, userId, false);
                return null;
            }
            case CHANGE_PRICE -> {
                Car car = owned(userId, id);
                BigDecimal next = nextPrice(car.getPrice(), request.price());
                CarResponse updated = carService.changePrice(id, next, userId);
                return updated.getPrice();
            }
            default -> throw new IllegalStateException("Unknown bulk action " + request.action());
        }
    }

    private Car owned(Long userId, Long id) {
        Car car = carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
        if (!dealerAccessService.canWorkOn(car, userId)) {
            throw ApiErrors.forbidden(ErrorCode.LISTING_NOT_OWNED);
        }
        return car;
    }

    /** Whole currency units (AZN/USD/EUR listings carry no cents); must stay above zero. */
    static BigDecimal nextPrice(BigDecimal current, BulkListingRequest.BulkPriceChange change) {
        BigDecimal next = change.mode() == BulkListingRequest.PriceMode.PERCENT
                ? current.multiply(BigDecimal.ONE.add(change.value().movePointLeft(2)))
                : current.add(change.value());
        next = next.setScale(0, RoundingMode.HALF_UP);
        if (next.signum() <= 0) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_BULK_PRICE_INVALID);
        }
        return next;
    }
}
