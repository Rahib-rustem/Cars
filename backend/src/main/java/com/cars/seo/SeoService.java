package com.cars.seo;

import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.common.SlugService;
import com.cars.seo.dto.SeoHubsResponse;
import com.cars.seo.dto.SeoLandingEntry;
import com.cars.seo.dto.SeoLandingsResponse;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.dto.VehicleMakeResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SeoService {

    private static final int POPULAR_HUB_LIMIT = 24;

    private final CarRepository carRepository;
    private final SlugService slugService;
    private final VehicleCatalogService vehicleCatalogService;

    @Value("${app.product.order-listings-enabled:false}")
    private boolean orderListingsEnabled;

    @Transactional(readOnly = true)
    public SitemapResponse getSitemapEntries() {
        List<Object[]> rows = orderListingsEnabled
                ? carRepository.findSitemapEntries()
                : carRepository.findSitemapEntriesExcludingOrder();
        List<SitemapEntryDto> cars = rows.stream()
                .map(row -> SitemapEntryDto.builder()
                        .path("/elanlar/" + row[0])
                        .lastModified(asLocalDateTime(row[1]))
                        .imageUrl(row[2] != null ? row[2].toString() : null)
                        .build())
                .toList();

        List<SitemapEntryDto> dealers = buildDealerEntries();

        return SitemapResponse.builder()
                .cars(cars)
                .dealers(dealers)
                .landings(buildLandings())
                .build();
    }

    /**
     * Live salons with at least one live listing: the salon page plus one page per make it stocks
     * ({@code /avtosalonlar/{slug}/{makeSlug}}). Before 2026-11-05 this list was always empty.
     */
    private List<SitemapEntryDto> buildDealerEntries() {
        Map<String, LocalDateTime> salons = new LinkedHashMap<>();
        Map<String, LocalDateTime> salonMakes = new LinkedHashMap<>();
        for (Object[] row : carRepository.findSalonSitemapRows(orderListingsEnabled)) {
            String slug = row[0].toString();
            LocalDateTime modified = asLocalDateTime(row[2]);
            salons.merge(slug, modified, SeoService::latest);
            if (row[1] != null) {
                String makeSlug = slugService.toSlug(row[1].toString());
                if (!makeSlug.isBlank()) {
                    salonMakes.merge("/avtosalonlar/" + slug + "/" + makeSlug, modified, SeoService::latest);
                }
            }
        }
        List<SitemapEntryDto> out = new ArrayList<>();
        salons.forEach((slug, modified) -> out.add(SitemapEntryDto.builder()
                .path("/avtosalonlar/" + slug).lastModified(modified).build()));
        salonMakes.forEach((path, modified) -> out.add(SitemapEntryDto.builder()
                .path(path).lastModified(modified).build()));
        return out;
    }

    private static LocalDateTime latest(LocalDateTime a, LocalDateTime b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.isAfter(b) ? a : b;
    }

    @Transactional(readOnly = true)
    public SeoLandingsResponse getLandings() {
        return buildLandings();
    }

    @Transactional(readOnly = true)
    public SeoHubsResponse getPopularHubs() {
        SeoLandingsResponse all = buildLandings();
        return new SeoHubsResponse(
                rankByCatalogPopularity(all.makes()).stream().limit(POPULAR_HUB_LIMIT).toList(),
                all.models().stream().limit(POPULAR_HUB_LIMIT).toList(),
                all.cities().stream().limit(POPULAR_HUB_LIMIT).toList()
        );
    }

    /**
     * Footer "popular makes" should read as curated brand priority (Mercedes, Hyundai, LADA, …),
     * not raw local listing counts — a couple of test listings for an obscure make shouldn't
     * outrank a household-name brand with fewer, but still real, listings. Makes with zero
     * active listings are still excluded (buildLandings already filters that) so every link
     * stays a live SEO hub, never an empty landing page.
     */
    // Package-private (not private) so the ranking/fuzzy-match logic can be unit tested
    // directly without needing real car listings in the DB.
    List<SeoLandingEntry> rankByCatalogPopularity(List<SeoLandingEntry> makes) {
        List<VehicleMakeResponse> popular = vehicleCatalogService.popularMakes();
        Map<String, Integer> rankByNameKey = new HashMap<>();
        for (int i = 0; i < popular.size(); i++) {
            rankByNameKey.putIfAbsent(normalizeMakeKey(popular.get(i).getName()), i);
        }
        return makes.stream()
                .sorted(Comparator.comparingInt(
                        (SeoLandingEntry e) -> rankByNameKey.getOrDefault(normalizeMakeKey(e.name()), Integer.MAX_VALUE)))
                .toList();
    }

    /**
     * Timestamp columns come back as LocalDateTime from JPQL but as java.sql.Timestamp from native
     * queries — and as Timestamp once wrapped in an expression like COALESCE(updated_at, created_at).
     * A blind (LocalDateTime) cast made /api/seo/sitemap throw for every request since 2026-07-25,
     * silently emptying the listings and hub sitemaps (found 2026-10-19).
     */
    static LocalDateTime asLocalDateTime(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof LocalDateTime ldt) {
            return ldt;
        }
        if (value instanceof java.sql.Timestamp ts) {
            return ts.toLocalDateTime();
        }
        if (value instanceof java.time.OffsetDateTime odt) {
            return odt.toLocalDateTime();
        }
        if (value instanceof java.time.Instant instant) {
            return LocalDateTime.ofInstant(instant, java.time.ZoneOffset.UTC);
        }
        throw new IllegalArgumentException("Unsupported timestamp type: " + value.getClass().getName());
    }

    /** Loose match between free-text listing makes ("LADA") and catalog names ("LADA (VAZ)"). */
    static String normalizeMakeKey(String name) {
        if (name == null) {
            return "";
        }
        return name.replaceAll("\\(.*?\\)", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");
    }

    @Transactional(readOnly = true)
    public Optional<SeoLandingEntry> resolveMakeHub(String makeSlug) {
        if (makeSlug == null || makeSlug.isBlank()) {
            return Optional.empty();
        }
        return buildLandings().makes().stream()
                .filter(e -> makeSlug.equals(e.slug()))
                .findFirst();
    }

    @Transactional(readOnly = true)
    public Optional<SeoLandingEntry> resolveModelHub(String makeSlug, String modelSlug) {
        if (makeSlug == null || modelSlug == null) {
            return Optional.empty();
        }
        return buildLandings().models().stream()
                .filter(e -> makeSlug.equals(e.makeSlug()) && modelSlug.equals(e.modelSlug()))
                .findFirst();
    }

    /**
     * Model hubs of a single make, for the crawlable mesh rendered on hub pages.
     * Deliberately avoids {@link #buildLandings()}: that aggregates every make,
     * model and city in the catalog, which is a lot of work (and payload) when the
     * caller only needs one make's models.
     */
    @Transactional(readOnly = true)
    public List<SeoLandingEntry> getModelsForMake(String makeSlug) {
        String makeName = resolveMakeName(makeSlug);
        if (makeName == null) {
            return List.of();
        }

        List<SeoLandingEntry> models = new ArrayList<>();
        for (Object[] row : carRepository.findModelLandingStatsByMake(makeName, CarStatus.ACTIVE)) {
            String modelName = (String) row[0];
            long count = (Long) row[1];
            LocalDateTime updated = asLocalDateTime(row[2]);
            String modelSlug = slugService.toSlug(modelName);
            if (isReservedHubSlug(modelSlug) || count < 1) continue;
            models.add(SeoLandingEntry.model(
                    makeName, makeSlug, modelName, modelSlug,
                    "/elanlar/marka/" + makeSlug + "/" + modelSlug,
                    count, updated
            ));
        }
        return models;
    }

    /**
     * Year hubs of a single make + model, for the crawlable mesh rendered on the model hub
     * and on sibling year hub pages. Scoped query, same reasoning as {@link #getModelsForMake}.
     */
    @Transactional(readOnly = true)
    public List<SeoLandingEntry> getYearsForModel(String makeSlug, String modelSlug) {
        String makeName = resolveMakeName(makeSlug);
        if (makeName == null) {
            return List.of();
        }
        String modelName = resolveModelName(makeName, makeSlug, modelSlug);
        if (modelName == null) {
            return List.of();
        }

        List<SeoLandingEntry> years = new ArrayList<>();
        for (Object[] row : carRepository.findYearLandingStatsByMakeAndModel(makeName, modelName, CarStatus.ACTIVE)) {
            Integer year = (Integer) row[0];
            long count = (Long) row[1];
            LocalDateTime updated = asLocalDateTime(row[2]);
            if (count < 1) continue;
            years.add(SeoLandingEntry.year(
                    makeName, makeSlug, modelName, modelSlug, year,
                    "/elanlar/marka/" + makeSlug + "/" + modelSlug + "/" + year,
                    count, updated
            ));
        }
        return years;
    }

    @Transactional(readOnly = true)
    public Optional<SeoLandingEntry> resolveYearHub(String makeSlug, String modelSlug, String yearRaw) {
        Integer year = parseYear(yearRaw);
        if (year == null) {
            return Optional.empty();
        }
        return getYearsForModel(makeSlug, modelSlug).stream()
                .filter(e -> year.equals(e.year()))
                .findFirst();
    }

    private static Integer parseYear(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Integer.valueOf(raw.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** Resolves a make slug back to its stored name — slugs are derived, not stored. */
    private String resolveMakeName(String makeSlug) {
        if (makeSlug == null || makeSlug.isBlank()) {
            return null;
        }
        return carRepository.findDistinctMakes(CarStatus.ACTIVE).stream()
                .filter(name -> makeSlug.equals(slugService.toSlug(name)))
                .findFirst()
                .orElse(null);
    }

    /** Resolves a model slug back to its stored name, scoped to one already-resolved make. */
    private String resolveModelName(String makeName, String makeSlug, String modelSlug) {
        if (modelSlug == null || modelSlug.isBlank()) {
            return null;
        }
        for (Object[] row : carRepository.findModelLandingStatsByMake(makeName, CarStatus.ACTIVE)) {
            String modelName = (String) row[0];
            if (modelSlug.equals(slugService.toSlug(modelName))) {
                return modelName;
            }
        }
        return null;
    }

    @Transactional(readOnly = true)
    public Optional<SeoLandingEntry> resolveCityHub(String citySlug) {
        if (citySlug == null || citySlug.isBlank()) {
            return Optional.empty();
        }
        return buildLandings().cities().stream()
                .filter(e -> citySlug.equals(e.slug()))
                .findFirst();
    }

    /**
     * City × make × model intersection hub — the long-tail combo (e.g. "Chevrolet Equinox
     * Bakıda") that plain make/model or city-only hubs can't cover. Only returns a hub when
     * the combo actually has listings (count >= 1); callers 404 on empty, same as every other
     * hub resolver here — never index/list an empty page.
     */
    @Transactional(readOnly = true)
    public Optional<SeoLandingEntry> resolveCityModelHub(String citySlug, String makeSlug, String modelSlug) {
        String cityName = resolveCityName(citySlug);
        if (cityName == null) {
            return Optional.empty();
        }
        String makeName = resolveMakeName(makeSlug);
        if (makeName == null) {
            return Optional.empty();
        }
        for (Object[] row : carRepository.findModelLandingStatsByLocationAndMake(cityName, makeName, CarStatus.ACTIVE)) {
            String modelName = (String) row[0];
            if (!modelSlug.equals(slugService.toSlug(modelName))) continue;
            long count = (Long) row[1];
            LocalDateTime updated = asLocalDateTime(row[2]);
            if (count < 1) return Optional.empty();
            return Optional.of(SeoLandingEntry.cityModel(
                    cityName, citySlug, makeName, makeSlug, modelName, modelSlug,
                    "/elanlar/sheher/" + citySlug + "/marka/" + makeSlug + "/" + modelSlug,
                    count, updated
            ));
        }
        return Optional.empty();
    }

    /** Resolves a city slug back to its stored location name — slugs are derived, not stored. */
    private String resolveCityName(String citySlug) {
        if (citySlug == null || citySlug.isBlank()) {
            return null;
        }
        return carRepository.findCityLandingStats(CarStatus.ACTIVE).stream()
                .map(row -> (String) row[0])
                .filter(name -> citySlug.equals(slugService.toSlug(name)))
                .findFirst()
                .orElse(null);
    }

    private SeoLandingsResponse buildLandings() {
        List<SeoLandingEntry> makes = new ArrayList<>();
        for (Object[] row : carRepository.findMakeLandingStats(CarStatus.ACTIVE)) {
            String name = (String) row[0];
            long count = (Long) row[1];
            LocalDateTime updated = asLocalDateTime(row[2]);
            String slug = slugService.toSlug(name);
            if (isReservedHubSlug(slug) || count < 1) continue;
            makes.add(SeoLandingEntry.make(name, slug, "/elanlar/marka/" + slug, count, updated));
        }

        List<SeoLandingEntry> models = new ArrayList<>();
        for (Object[] row : carRepository.findModelLandingStats(CarStatus.ACTIVE)) {
            String makeName = (String) row[0];
            String modelName = (String) row[1];
            long count = (Long) row[2];
            LocalDateTime updated = asLocalDateTime(row[3]);
            String makeSlug = slugService.toSlug(makeName);
            String modelSlug = slugService.toSlug(modelName);
            if (isReservedHubSlug(makeSlug) || isReservedHubSlug(modelSlug) || count < 1) continue;
            models.add(SeoLandingEntry.model(
                    makeName, makeSlug, modelName, modelSlug,
                    "/elanlar/marka/" + makeSlug + "/" + modelSlug,
                    count, updated
            ));
        }

        List<SeoLandingEntry> cities = new ArrayList<>();
        for (Object[] row : carRepository.findCityLandingStats(CarStatus.ACTIVE)) {
            String name = (String) row[0];
            long count = (Long) row[1];
            LocalDateTime updated = asLocalDateTime(row[2]);
            String slug = slugService.toSlug(name);
            if (isReservedHubSlug(slug) || count < 1) continue;
            cities.add(SeoLandingEntry.city(name, slug, "/elanlar/sheher/" + slug, count, updated));
        }

        List<SeoLandingEntry> years = new ArrayList<>();
        for (Object[] row : carRepository.findYearLandingStats(CarStatus.ACTIVE)) {
            String makeName = (String) row[0];
            String modelName = (String) row[1];
            Integer year = (Integer) row[2];
            long count = (Long) row[3];
            LocalDateTime updated = asLocalDateTime(row[4]);
            String makeSlug = slugService.toSlug(makeName);
            String modelSlug = slugService.toSlug(modelName);
            if (isReservedHubSlug(makeSlug) || isReservedHubSlug(modelSlug) || count < 1) continue;
            years.add(SeoLandingEntry.year(
                    makeName, makeSlug, modelName, modelSlug, year,
                    "/elanlar/marka/" + makeSlug + "/" + modelSlug + "/" + year,
                    count, updated
            ));
        }

        List<SeoLandingEntry> cityModels = new ArrayList<>();
        for (Object[] row : carRepository.findCityModelLandingStats(CarStatus.ACTIVE)) {
            String cityName = (String) row[0];
            String makeName = (String) row[1];
            String modelName = (String) row[2];
            long count = (Long) row[3];
            LocalDateTime updated = asLocalDateTime(row[4]);
            String citySlug = slugService.toSlug(cityName);
            String makeSlug = slugService.toSlug(makeName);
            String modelSlug = slugService.toSlug(modelName);
            if (isReservedHubSlug(citySlug) || isReservedHubSlug(makeSlug) || isReservedHubSlug(modelSlug) || count < 1) {
                continue;
            }
            cityModels.add(SeoLandingEntry.cityModel(
                    cityName, citySlug, makeName, makeSlug, modelName, modelSlug,
                    "/elanlar/sheher/" + citySlug + "/marka/" + makeSlug + "/" + modelSlug,
                    count, updated
            ));
        }

        return new SeoLandingsResponse(makes, models, cities, years, cityModels);
    }

    /** Structural segments under /elanlar — never treat as make/model/city hub slugs. */
    private static boolean isReservedHubSlug(String slug) {
        return "listing".equals(slug)
                || "yarat".equals(slug)
                || "marka".equals(slug)
                || "sheher".equals(slug);
    }
}
