package com.cars.car;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class CarSpecification {

    public static Specification<Car> filter(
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
            List<String> extras,
            Boolean hasHit,
            Boolean painted,
            Boolean forParts,
            Boolean vinVerified,
            Integer doors,
            Boolean goodDeal,
            CarStatus status
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            CarStatus effectiveStatus = status != null ? status : CarStatus.ACTIVE;
            predicates.add(cb.equal(root.get("status"), effectiveStatus));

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
                for (String extra : extras) {
                    if (!StringUtils.hasText(extra)) continue;
                    String needle = extra.trim().toLowerCase();
                    predicates.add(cb.like(cb.lower(root.get("extras")), "%" + needle + "%"));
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
            if (Boolean.TRUE.equals(goodDeal)) {
                predicates.add(root.get("priceBadge").in(PriceBadge.GREAT_DEAL, PriceBadge.GOOD_PRICE));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
