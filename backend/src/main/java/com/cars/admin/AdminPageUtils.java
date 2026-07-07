package com.cars.admin;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Map;

public final class AdminPageUtils {

    private AdminPageUtils() {}

    /** Remap API-facing sort keys to JPA property paths. */
    public static Pageable remapSort(Pageable pageable, Map<String, String> fieldMap) {
        if (pageable.getSort().isUnsorted()) {
            return pageable;
        }
        Sort mapped = Sort.unsorted();
        for (Sort.Order order : pageable.getSort()) {
            String property = fieldMap.getOrDefault(order.getProperty(), order.getProperty());
            mapped = mapped.and(Sort.by(order.getDirection(), property));
        }
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), mapped);
    }
}
