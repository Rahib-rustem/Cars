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
            Integer mileageMax,
            FuelType fuelType,
            Transmission transmission,
            CarCondition condition,
            String bodyType,
            String location,
            Boolean availableByOrder,
            Boolean creditAvailable,
            Boolean barterPossible,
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
            // turbo.az: Hamısı / Satışdadır / Sifarişlə
            if (availableByOrder != null) {
                predicates.add(cb.equal(root.get("availableByOrder"), availableByOrder));
            }
            if (Boolean.TRUE.equals(creditAvailable)) {
                predicates.add(cb.isTrue(root.get("creditAvailable")));
            }
            if (Boolean.TRUE.equals(barterPossible)) {
                predicates.add(cb.isTrue(root.get("barterPossible")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
