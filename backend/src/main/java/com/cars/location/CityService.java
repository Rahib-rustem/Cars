package com.cars.location;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CityService {

    private final CityRepository cityRepository;

    @Transactional(readOnly = true)
    public List<CityResponse> listCities(String search, String locale) {
        String normalizedSearch = search == null || search.isBlank() ? null : search.trim();
        String normalizedLocale = normalizeLocale(locale);
        return cityRepository.searchActive(normalizedSearch).stream()
                .map(city -> CityResponse.from(city, normalizedLocale))
                .toList();
    }

    private static String normalizeLocale(String locale) {
        if (locale == null || locale.isBlank()) {
            return "az";
        }
        String primary = locale.split("[,_-]")[0].trim().toLowerCase();
        return switch (primary) {
            case "en", "ru", "az" -> primary;
            default -> "az";
        };
    }
}
