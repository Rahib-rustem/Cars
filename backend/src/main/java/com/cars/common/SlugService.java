package com.cars.common;

import com.cars.car.CarRepository;
import com.cars.dealer.DealerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Generates URL-safe slugs for cars and dealers.
 * Format: {make}-{model}-{year}-{id}
 * Examples: toyota-camry-2022-143, bmw-3-seriya-2021-88
 */
@Service
@RequiredArgsConstructor
public class SlugService {

    private final CarRepository carRepository;
    private final DealerRepository dealerRepository;

    private static final Pattern NON_LATIN        = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE        = Pattern.compile("\\s+");
    private static final Pattern MULTIPLE_DASHES   = Pattern.compile("-{2,}");

    // ─────────────────────────────────────────────
    // Car slug: {make}-{model}-{year}-{id}
    // ─────────────────────────────────────────────

    public String generateCarSlug(String make, String model, Integer year, Long id) {
        String base = make + " " + model + " " + year;
        String slug = toSlug(base) + "-" + id;
        return slug;
    }

    // ─────────────────────────────────────────────
    // Dealer slug: {companyName}-{id}
    // ─────────────────────────────────────────────

    public String generateDealerSlug(String companyName, Long id) {
        return toSlug(companyName) + "-" + id;
    }

    // ─────────────────────────────────────────────
    // Core transformation
    // ─────────────────────────────────────────────

    public String toSlug(String input) {
        if (input == null || input.isBlank()) return "listing";

        // Azerbaijani characters → Latin equivalents
        String normalized = input.toLowerCase(Locale.ROOT)
                .replace("ə", "e")
                .replace("ö", "o")
                .replace("ü", "u")
                .replace("ğ", "g")
                .replace("ş", "sh")
                .replace("ç", "ch")
                .replace("ı", "i");

        // Normalize Unicode (remove diacritics from remaining chars)
        normalized = Normalizer.normalize(normalized, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");

        // Replace spaces with dashes
        normalized = WHITESPACE.matcher(normalized).replaceAll("-");

        // Remove non-latin chars
        normalized = NON_LATIN.matcher(normalized).replaceAll("");

        // Collapse consecutive dashes
        normalized = MULTIPLE_DASHES.matcher(normalized).replaceAll("-");

        // Trim leading/trailing dashes
        normalized = normalized.replaceAll("^-+|-+$", "");

        return normalized.isBlank() ? "listing" : normalized;
    }
}
