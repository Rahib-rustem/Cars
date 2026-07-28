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
 * Car format: {id}-{make}-{model}-{year} (id first — unique, unambiguous).
 * Examples: 143-toyota-camry-2022, 88-bmw-3-seriya-2021
 */
@Service
@RequiredArgsConstructor
public class SlugService {

    private final CarRepository carRepository;
    private final DealerRepository dealerRepository;

    private static final Pattern NON_LATIN        = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE        = Pattern.compile("\\s+");
    private static final Pattern MULTIPLE_DASHES   = Pattern.compile("-{2,}");
    /** New canonical: leading numeric id. */
    private static final Pattern LEADING_ID        = Pattern.compile("^(\\d+)(?:-|$)");
    /** Legacy: trailing numeric id ({make}-{model}-{year}-{id}). */
    private static final Pattern TRAILING_ID       = Pattern.compile("-(\\d+)$");

    // ─────────────────────────────────────────────
    // Car slug: {id}-{make}-{model}-{year}
    // ─────────────────────────────────────────────

    public String generateCarSlug(String make, String model, Integer year, Long id) {
        String base = make + " " + model + " " + year;
        return id + "-" + toSlug(base);
    }

    /**
     * Extract listing id from a car slug when present.
     * Supports canonical {@code 39-mercedes-...} and legacy {@code ...-2020-39}.
     */
    public Long extractCarIdFromSlug(String slug) {
        if (slug == null || slug.isBlank()) {
            return null;
        }
        String trimmed = slug.trim();
        if (trimmed.chars().allMatch(Character::isDigit)) {
            try {
                return Long.parseLong(trimmed);
            } catch (NumberFormatException e) {
                return null;
            }
        }
        var leading = LEADING_ID.matcher(trimmed);
        if (leading.find()) {
            try {
                return Long.parseLong(leading.group(1));
            } catch (NumberFormatException ignored) {
                // fall through
            }
        }
        var trailing = TRAILING_ID.matcher(trimmed);
        if (trailing.find()) {
            try {
                return Long.parseLong(trailing.group(1));
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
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
