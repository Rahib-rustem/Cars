package com.cars.car;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class CarSpecification {

    public static Specification<Car> filter(
            Long id,
            String make,
            String model,
            Integer yearMin,
            Integer yearMax,
            BigDecimal priceMin,
            BigDecimal priceMax,
            Integer mileageMin,
            Integer mileageMax,
            FuelType fuelType,
            Transmission transmission,
            CarCondition condition,
            String bodyType,
            String location,
            Boolean availableByOrder,
            Boolean creditAvailable,
            Boolean barterPossible,
            String color,
            String drivetrain,
            Integer engineSizeMin,
            Integer engineSizeMax,
            Integer horsepowerMin,
            Integer horsepowerMax,
            Integer seats,
            String marketId,
            String sellerType,
            List<List<String>> extras,
            Boolean hasHit,
            Boolean painted,
            Boolean forParts,
            Boolean vinVerified,
            Integer doors,
            CarStatus status
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            CarStatus effectiveStatus = status != null ? status : CarStatus.ACTIVE;
            predicates.add(cb.equal(root.get("status"), effectiveStatus));

            if (id != null) {
                predicates.add(cb.equal(root.get("id"), id));
            }
            if (StringUtils.hasText(make)) {
                predicates.add(cb.like(cb.lower(root.get("make")), "%" + make.toLowerCase() + "%"));
            }
            if (StringUtils.hasText(model)) {
                predicates.add(cb.like(cb.lower(root.get("model")), "%" + model.toLowerCase() + "%"));
            }
            if (yearMin != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("year"), yearMin));
            }
            if (yearMax != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("year"), yearMax));
            }
            if (priceMin != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), priceMin));
            }
            if (priceMax != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), priceMax));
            }
            if (mileageMin != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("mileage"), mileageMin));
            }
            if (mileageMax != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("mileage"), mileageMax));
            }
            if (fuelType != null) {
                predicates.add(cb.equal(root.get("fuelType"), fuelType));
            }
            if (transmission != null) {
                predicates.add(cb.equal(root.get("transmission"), transmission));
            }
            if (condition != null) {
                predicates.add(cb.equal(root.get("condition"), condition));
            }
            if (StringUtils.hasText(bodyType)) {
                // Listings store category names like "Hetçbek, 5 qapı"; filter may pass base type "Hetçbek"
                predicates.add(cb.like(cb.lower(root.get("bodyType")), bodyType.toLowerCase() + "%"));
            }
            if (StringUtils.hasText(location)) {
                predicates.add(cb.like(cb.lower(root.get("location")), "%" + location.toLowerCase() + "%"));
            }
            if (availableByOrder != null) {
                predicates.add(cb.equal(root.get("availableByOrder"), availableByOrder));
            }
            if (Boolean.TRUE.equals(creditAvailable)) {
                predicates.add(cb.isTrue(root.get("creditAvailable")));
            }
            if (Boolean.TRUE.equals(barterPossible)) {
                predicates.add(cb.isTrue(root.get("barterPossible")));
            }
            if (StringUtils.hasText(color)) {
                predicates.add(cb.like(cb.lower(root.get("color")), "%" + color.toLowerCase() + "%"));
            }
            if (StringUtils.hasText(drivetrain)) {
                predicates.add(cb.like(cb.lower(root.get("drivetrain")), "%" + drivetrain.toLowerCase() + "%"));
            }
            if (engineSizeMin != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("engineSize"), engineSizeMin));
            }
            if (engineSizeMax != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("engineSize"), engineSizeMax));
            }
            if (horsepowerMin != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("horsepower"), horsepowerMin));
            }
            if (horsepowerMax != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("horsepower"), horsepowerMax));
            }
            if (seats != null) {
                predicates.add(cb.equal(root.get("seats"), seats));
            }
            if (StringUtils.hasText(marketId)) {
                predicates.add(cb.equal(root.get("marketId"), marketId));
            }
            if (StringUtils.hasText(sellerType)) {
                if ("dealer".equalsIgnoreCase(sellerType)) {
                    predicates.add(cb.isNotNull(root.get("dealer")));
                } else if ("private".equalsIgnoreCase(sellerType)) {
                    predicates.add(cb.isNull(root.get("dealer")));
                }
            }
            if (extras != null) {
                for (List<String> group : extras) {
                    if (group == null || group.isEmpty()) {
                        continue;
                    }
                    List<Predicate> aliases = new ArrayList<>();
                    for (String extra : group) {
                        if (!StringUtils.hasText(extra)) {
                            continue;
                        }
                        aliases.add(extrasContainsToken(cb, root.get("extras"), extra.trim()));
                    }
                    if (aliases.size() == 1) {
                        predicates.add(aliases.get(0));
                    } else if (aliases.size() > 1) {
                        predicates.add(cb.or(aliases.toArray(new Predicate[0])));
                    }
                }
            }
            if (hasHit != null) {
                if (Boolean.TRUE.equals(hasHit)) {
                    predicates.add(cb.isTrue(root.get("hasHit")));
                } else {
                    predicates.add(cb.or(cb.isFalse(root.get("hasHit")), cb.isNull(root.get("hasHit"))));
                }
            }
            if (painted != null) {
                if (Boolean.TRUE.equals(painted)) {
                    predicates.add(cb.isTrue(root.get("painted")));
                } else {
                    predicates.add(cb.or(cb.isFalse(root.get("painted")), cb.isNull(root.get("painted"))));
                }
            }
            if (forParts != null) {
                if (Boolean.TRUE.equals(forParts)) {
                    predicates.add(cb.isTrue(root.get("forParts")));
                } else {
                    predicates.add(cb.or(cb.isFalse(root.get("forParts")), cb.isNull(root.get("forParts"))));
                }
            }
            if (Boolean.TRUE.equals(vinVerified)) {
                predicates.add(cb.isTrue(root.get("vinVerified")));
            }
            if (doors != null) {
                predicates.add(cb.equal(root.get("doors"), doors));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /** Public dealer storefront — same order-listing gate as {@link CarService#getCars}. */
    public static Specification<Car> dealerPublicStorefront(
            Long dealerId,
            CarStatus status,
            boolean orderListingsEnabled
    ) {
        return dealerPublicStorefront(dealerId, status, orderListingsEnabled, null);
    }

    /** {@code make} (case-insensitive, optional) narrows the storefront to one brand — the salon×make page. */
    public static Specification<Car> dealerPublicStorefront(
            Long dealerId,
            CarStatus status,
            boolean orderListingsEnabled,
            String make
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("dealer").get("id"), dealerId));
            predicates.add(cb.equal(root.get("status"), status));
            if (!orderListingsEnabled) {
                predicates.add(cb.or(
                        cb.isFalse(root.get("availableByOrder")),
                        cb.isNull(root.get("availableByOrder"))
                ));
            }
            if (make != null && !make.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("make")), make.trim().toLowerCase(java.util.Locale.ROOT)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /** Comma-separated extras column — match a whole token, not a substring of another id. */
    private static Predicate extrasContainsToken(
            jakarta.persistence.criteria.CriteriaBuilder cb,
            jakarta.persistence.criteria.Path<String> extrasCol,
            String token
    ) {
        String needle = token.toLowerCase(java.util.Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        var col = cb.lower(cb.coalesce(extrasCol, ""));
        char escape = '\\';
        return cb.or(
                cb.equal(col, needle),
                cb.like(col, needle + ",%", escape),
                cb.like(col, "%," + needle + ",%", escape),
                cb.like(col, "%," + needle, escape)
        );
    }
}
