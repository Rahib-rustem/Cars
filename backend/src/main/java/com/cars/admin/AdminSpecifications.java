package com.cars.admin;

import com.cars.car.Car;
import com.cars.car.CarStatus;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.user.Role;
import com.cars.user.User;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class AdminSpecifications {

    private AdminSpecifications() {}

    public static Specification<Car> cars(CarStatus status, String search) {
        return (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (status != null) {
                preds.add(cb.equal(root.get("status"), status));
            }
            if (search != null && !search.isBlank()) {
                String q = "%" + search.trim().toLowerCase() + "%";
                var dealer = root.join("dealer", JoinType.LEFT);
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("make")), q),
                        cb.like(cb.lower(root.get("model")), q),
                        cb.like(cb.lower(root.get("location")), q),
                        cb.like(cb.lower(root.get("vin")), q),
                        cb.like(cb.lower(dealer.get("companyName")), q)
                ));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
    }

    public static Specification<Dealer> dealers(Boolean verified, DealerBusinessType businessType, String search) {
        return (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (verified != null) {
                preds.add(cb.equal(root.get("verified"), verified));
            }
            if (businessType != null) {
                preds.add(cb.equal(root.get("businessType"), businessType));
            }
            if (search != null && !search.isBlank()) {
                String q = "%" + search.trim().toLowerCase() + "%";
                var user = root.join("user", JoinType.LEFT);
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("companyName")), q),
                        cb.like(cb.lower(root.get("city")), q),
                        cb.like(cb.lower(user.get("email")), q)
                ));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
    }

    public static Specification<User> users(String search) {
        return (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            // Platform users only — admins are managed under /admin/admin-users
            preds.add(cb.notEqual(root.get("role"), Role.ADMIN));

            if (search != null && !search.isBlank()) {
                String q = "%" + search.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("firstName")), q),
                        cb.like(cb.lower(root.get("lastName")), q),
                        cb.like(cb.lower(root.get("email")), q),
                        cb.like(cb.lower(root.get("phone")), q)
                ));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
    }
}
