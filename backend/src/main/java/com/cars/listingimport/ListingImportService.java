package com.cars.listingimport;

import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.MileageUnit;
import com.cars.car.PriceCurrency;
import com.cars.car.Transmission;
import com.cars.common.ApiErrors;
import com.cars.common.AzPhone;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.common.ratelimit.RateLimitStore;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerAccessService;
import com.cars.dealer.DealerPermission;
import com.cars.vehicle.VehicleCatalogService;
import com.cars.vehicle.VehicleCatalogService.CatalogNameMatch;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Dealer bulk import: file → checked rows (nothing created) → confirm → one DRAFT per usable row.
 * Every rule is the create form's own: make/model/colour/body/drivetrain must be catalog names,
 * the request passes {@link CreateCarRequest}'s validation (photos aside — a draft has none yet),
 * by-order follows {@link CarService#assertMayListByOrder}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ListingImportService {

    public static final int MAX_ROWS = 200;
    public static final long MAX_FILE_BYTES = 2L * 1024 * 1024;
    static final Duration PREVIEW_LIFETIME = Duration.ofMinutes(30);
    static final int PREVIEWS_PER_HOUR = 20;

    private final CarService carService;
    private final DealerAccessService dealerAccessService;
    private final VehicleCatalogService catalog;
    private final Validator validator;
    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;
    private final RateLimitStore rateLimitStore;

    /** A checked row kept between preview and confirm. */
    public record StagedRow(int row, CreateCarRequest request) {
    }

    // ─── preview ────────────────────────────────────────────────────────────

    public ImportPreviewResponse preview(Long userId, byte[] bytes, String filename) {
        Dealer dealer = dealerAccessService.require(userId, DealerPermission.MANAGE);
        if (bytes != null && bytes.length > MAX_FILE_BYTES) {
            throw ApiErrors.of(ErrorCode.IMPORT_FILE_TOO_LARGE, HttpStatus.BAD_REQUEST, Map.of("maxMb", 2));
        }
        String limitKey = "rl:import-preview:" + userId;
        if (rateLimitStore.getCount(limitKey, Duration.ofHours(1)) >= PREVIEWS_PER_HOUR) {
            throw ApiErrors.tooManyRequests(ErrorCode.IMPORT_RATE_LIMIT);
        }
        rateLimitStore.increment(limitKey, Duration.ofHours(1));

        List<ImportFileReader.ParsedRow> parsed = ImportFileReader.read(bytes, filename, MAX_ROWS);
        Lookups lookups = Lookups.from(catalog);
        boolean mayListByOrder = mayListByOrder(dealer);

        List<ImportPreviewResponse.Row> rows = new ArrayList<>();
        List<StagedRow> staged = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (ImportFileReader.ParsedRow p : parsed) {
            List<ImportRowError> errors = new ArrayList<>();
            CreateCarRequest request = toRequest(p.values(), dealer, lookups, mayListByOrder, errors);
            if (errors.isEmpty()) {
                String key = (request.getMake() + "|" + request.getModel() + "|" + request.getYear() + "|"
                        + request.getMileage() + "|" + (request.getVin() == null ? "" : request.getVin())).toLowerCase(Locale.ROOT);
                if (!seen.add(key)) {
                    errors.add(new ImportRowError(null, "import.duplicate_in_file", null, null));
                }
            }
            if (errors.isEmpty()) {
                staged.add(new StagedRow(p.rowNumber(), request));
                rows.add(new ImportPreviewResponse.Row(p.rowNumber(), true, summary(request), List.of()));
            } else {
                rows.add(new ImportPreviewResponse.Row(p.rowNumber(), false, null, errors));
            }
        }
        UUID token = staged.isEmpty() ? null : stage(userId, staged);
        return new ImportPreviewResponse(token, staged.size(), rows.size() - staged.size(), rows);
    }

    private boolean mayListByOrder(Dealer dealer) {
        try {
            carService.assertMayListByOrder(dealer);
            return true;
        } catch (ApiException e) {
            return false;
        }
    }

    private UUID stage(Long userId, List<StagedRow> staged) {
        UUID token = UUID.randomUUID();
        try {
            jdbc.update("INSERT INTO listing_import_previews (token, user_id, rows_json) VALUES (?, ?, ?::jsonb)",
                    token, userId, objectMapper.writeValueAsString(staged));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not store import preview", e);
        }
        return token;
    }

    // ─── confirm ────────────────────────────────────────────────────────────

    /**
     * Creates the drafts of a preview. Idempotent: confirming again returns the first result and
     * creates nothing. Each row in its own transaction — one bad row never loses the others.
     */
    public ImportCommitResponse commit(Long userId, UUID token) {
        Dealer dealer = dealerAccessService.require(userId, DealerPermission.MANAGE);
        List<Map<String, Object>> found = jdbc.queryForList(
                "SELECT rows_json::text AS rows_json, created_at, committed_at, result_json::text AS result_json "
                        + "FROM listing_import_previews WHERE token = ? AND user_id = ?", token, userId);
        if (found.isEmpty()) {
            throw ApiErrors.notFound(ErrorCode.IMPORT_PREVIEW_NOT_FOUND);
        }
        Map<String, Object> preview = found.get(0);
        if (preview.get("result_json") != null) {
            return read((String) preview.get("result_json"), new TypeReference<>() {});
        }
        if (preview.get("committed_at") != null) {
            throw ApiErrors.conflict(ErrorCode.IMPORT_PREVIEW_IN_PROGRESS);
        }
        LocalDateTime created = ((java.sql.Timestamp) preview.get("created_at")).toLocalDateTime();
        if (created.plus(PREVIEW_LIFETIME).isBefore(LocalDateTime.now())) {
            throw ApiErrors.of(ErrorCode.IMPORT_PREVIEW_EXPIRED, HttpStatus.GONE);
        }
        int claimed = jdbc.update("UPDATE listing_import_previews SET committed_at = now() "
                + "WHERE token = ? AND committed_at IS NULL", token);
        if (claimed == 0) {
            throw ApiErrors.conflict(ErrorCode.IMPORT_PREVIEW_IN_PROGRESS);
        }
        List<StagedRow> staged = read((String) preview.get("rows_json"), new TypeReference<>() {});
        List<ImportCommitResponse.Row> results = new ArrayList<>();
        int createdCount = 0;
        for (StagedRow row : staged) {
            try {
                CarResponse car = carService.createImportDraft(row.request(), dealer, userId);
                results.add(new ImportCommitResponse.Row(row.row(), car.getId(), null));
                createdCount++;
            } catch (ApiException e) {
                results.add(new ImportCommitResponse.Row(row.row(), null, e.getErrorCode().getCode()));
            } catch (RuntimeException e) {
                log.warn("Bulk import: row {} of preview {} failed", row.row(), token, e);
                results.add(new ImportCommitResponse.Row(row.row(), null, ErrorCode.INTERNAL_ERROR.getCode()));
            }
        }
        ImportCommitResponse response = new ImportCommitResponse(createdCount, staged.size() - createdCount, results);
        try {
            jdbc.update("UPDATE listing_import_previews SET result_json = ?::jsonb WHERE token = ?",
                    objectMapper.writeValueAsString(response), token);
        } catch (JsonProcessingException e) {
            log.warn("Bulk import: result of preview {} not stored", token, e);
        }
        return response;
    }

    private <T> T read(String json, TypeReference<T> type) {
        try {
            return objectMapper.readValue(json, type);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored import preview is unreadable", e);
        }
    }

    // ─── one row → request ──────────────────────────────────────────────────

    CreateCarRequest toRequest(Map<ImportColumn, String> v, Dealer dealer, Lookups lookups,
                               boolean mayListByOrder, List<ImportRowError> errors) {
        for (ImportColumn c : ImportColumn.values()) {
            if (c.required && !v.containsKey(c)) {
                errors.add(ImportRowError.of(c, "import.required", null));
            }
        }
        CreateCarRequest r = new CreateCarRequest();

        if (v.containsKey(ImportColumn.MAKE)) {
            CatalogNameMatch m = catalog.matchMakeModel(v.get(ImportColumn.MAKE), v.get(ImportColumn.MODEL));
            if (m.make() == null) {
                errors.add(new ImportRowError(ImportColumn.MAKE.header, "import.make_not_found",
                        v.get(ImportColumn.MAKE), m.makeSuggestion()));
            } else {
                r.setMake(m.make());
                if (v.containsKey(ImportColumn.MODEL)) {
                    if (m.model() == null) {
                        errors.add(new ImportRowError(ImportColumn.MODEL.header, "import.model_not_found",
                                v.get(ImportColumn.MODEL), m.modelSuggestion()));
                    } else {
                        r.setModel(m.model());
                    }
                }
            }
        }

        Integer year = integer(v, ImportColumn.YEAR, errors);
        if (year != null && (year < 1900 || year > Year.now().getValue() + 1)) {
            errors.add(ImportRowError.of(ImportColumn.YEAR, "import.year_range", v.get(ImportColumn.YEAR)));
        } else {
            r.setYear(year);
        }

        BigDecimal price = decimal(v, ImportColumn.PRICE, errors);
        if (price != null && price.signum() <= 0) {
            errors.add(ImportRowError.of(ImportColumn.PRICE, "import.number_invalid", v.get(ImportColumn.PRICE)));
        } else {
            r.setPrice(price);
        }

        if (v.containsKey(ImportColumn.CURRENCY)) {
            PriceCurrency currency = currency(v.get(ImportColumn.CURRENCY));
            if (currency == null) {
                errors.add(ImportRowError.of(ImportColumn.CURRENCY, "import.currency_invalid", v.get(ImportColumn.CURRENCY)));
            }
            r.setPriceCurrency(currency);
        }

        Integer mileage = integer(v, ImportColumn.MILEAGE, errors);
        if (mileage != null && mileage < 0) {
            errors.add(ImportRowError.of(ImportColumn.MILEAGE, "import.number_invalid", v.get(ImportColumn.MILEAGE)));
        } else {
            r.setMileage(mileage);
        }
        r.setMileageUnit(MileageUnit.km);
        // Same rule as the web form (deriveConditionFromMileage): 0 km = new.
        r.setCondition(mileage != null && mileage == 0 ? com.cars.car.CarCondition.NEW : com.cars.car.CarCondition.USED);

        if (v.containsKey(ImportColumn.FUEL)) {
            FuelType fuel = Lookups.FUELS.get(ImportColumn.fold(v.get(ImportColumn.FUEL)));
            if (fuel == null) {
                errors.add(ImportRowError.of(ImportColumn.FUEL, "import.fuel_invalid", v.get(ImportColumn.FUEL)));
            }
            r.setFuelType(fuel);
        }
        if (v.containsKey(ImportColumn.TRANSMISSION)) {
            Transmission t = Lookups.TRANSMISSIONS.get(ImportColumn.fold(v.get(ImportColumn.TRANSMISSION)));
            if (t == null) {
                errors.add(ImportRowError.of(ImportColumn.TRANSMISSION, "import.transmission_invalid", v.get(ImportColumn.TRANSMISSION)));
            }
            r.setTransmission(t);
        }
        r.setColor(option(v, ImportColumn.COLOR, lookups.colors(), "import.color_invalid", errors));
        r.setBodyType(option(v, ImportColumn.BODY, lookups.bodies(), "import.body_invalid", errors));
        r.setDrivetrain(option(v, ImportColumn.DRIVETRAIN, lookups.drivetrains(), "import.drivetrain_invalid", errors));

        if (v.containsKey(ImportColumn.ENGINE) && r.getFuelType() != FuelType.ELECTRIC) {
            BigDecimal litres = decimal(v, ImportColumn.ENGINE, errors);
            if (litres != null) {
                if (litres.compareTo(new BigDecimal("0.1")) < 0 || litres.compareTo(new BigDecimal("10")) > 0) {
                    errors.add(ImportRowError.of(ImportColumn.ENGINE, "import.engine_invalid", v.get(ImportColumn.ENGINE)));
                } else {
                    r.setEngineSize(litres.multiply(BigDecimal.valueOf(1000)).intValue());
                }
            }
        }

        boolean byOrder = false;
        if (v.containsKey(ImportColumn.BY_ORDER)) {
            Boolean yes = Lookups.YES_NO.get(ImportColumn.fold(v.get(ImportColumn.BY_ORDER)));
            if (yes == null) {
                errors.add(ImportRowError.of(ImportColumn.BY_ORDER, "import.yes_no_invalid", v.get(ImportColumn.BY_ORDER)));
            } else if (yes && !mayListByOrder) {
                errors.add(ImportRowError.of(ImportColumn.BY_ORDER, "import.order_not_allowed", v.get(ImportColumn.BY_ORDER)));
            } else {
                byOrder = yes;
            }
        }
        r.setAvailableByOrder(byOrder);
        r.setLocation(byOrder ? null : v.getOrDefault(ImportColumn.CITY, dealer.getCity()));
        r.setVin(v.get(ImportColumn.VIN) == null ? null : v.get(ImportColumn.VIN).toUpperCase(Locale.ROOT));
        r.setDescription(v.get(ImportColumn.DESCRIPTION));
        // A dealer listing always shows the salon's own name and phone (CarService ignores the form's).
        r.setContactName(dealer.getCompanyName());
        // normalized first: salons often store "+994 12 345 67 89", and the request only takes
        // +994XXXXXXXXX — every row of such a salon failed on «salon» (found 2026-11-26, R7)
        r.setContactPhone(AzPhone.normalize(dealer.getPhone()));

        if (errors.isEmpty()) {
            for (ConstraintViolation<CreateCarRequest> violation : validator.validate(r)) {
                String property = violation.getPropertyPath().toString();
                if (property.startsWith("imageUrls")) {
                    continue; // drafts get their photos before publishing
                }
                errors.add(new ImportRowError(columnFor(property), "import.field_invalid",
                        violation.getMessage(), null));
            }
        }
        return r;
    }

    private static String columnFor(String property) {
        return switch (property) {
            case "vin" -> ImportColumn.VIN.header;
            case "description" -> ImportColumn.DESCRIPTION.header;
            case "contactName", "contactPhone" -> "salon";
            default -> property;
        };
    }

    private static String option(Map<ImportColumn, String> v, ImportColumn column, Map<String, String> allowed,
                                 String code, List<ImportRowError> errors) {
        String raw = v.get(column);
        if (raw == null) {
            return null;
        }
        String canonical = allowed.get(ImportColumn.fold(raw));
        if (canonical == null) {
            errors.add(ImportRowError.of(column, code, raw));
        }
        return canonical;
    }

    private static Integer integer(Map<ImportColumn, String> v, ImportColumn column, List<ImportRowError> errors) {
        BigDecimal d = decimal(v, column, errors);
        if (d == null) {
            return null;
        }
        try {
            return d.intValueExact();
        } catch (ArithmeticException e) {
            errors.add(ImportRowError.of(column, "import.number_invalid", v.get(column)));
            return null;
        }
    }

    /** "32 500", "32500", "32500.50", "32500,50", "1,6" — spaces and non-breaking spaces ignored. */
    private static BigDecimal decimal(Map<ImportColumn, String> v, ImportColumn column, List<ImportRowError> errors) {
        String raw = v.get(column);
        if (raw == null) {
            return null;
        }
        String s = raw.replaceAll("[\\s\\u00A0\\u202F]", "");
        if (s.matches("\\d+,\\d{1,2}")) {
            s = s.replace(',', '.');
        } else {
            s = s.replace(",", "");
        }
        try {
            return new BigDecimal(s);
        } catch (NumberFormatException e) {
            errors.add(ImportRowError.of(column, "import.number_invalid", raw));
            return null;
        }
    }

    private static PriceCurrency currency(String raw) {
        return switch (ImportColumn.fold(raw)) {
            case "azn", "₼", "manat" -> PriceCurrency.AZN;
            case "usd", "$", "dollar" -> PriceCurrency.USD;
            case "eur", "€", "avro", "euro" -> PriceCurrency.EUR;
            default -> null;
        };
    }

    private static String summary(CreateCarRequest r) {
        return r.getMake() + " " + r.getModel() + " " + r.getYear() + " · "
                + r.getPrice().stripTrailingZeros().toPlainString() + " " + r.getPriceCurrency();
    }

    /** Catalog names the form offers, folded → canonical. */
    record Lookups(Map<String, String> colors, Map<String, String> bodies, Map<String, String> drivetrains) {

        static final Map<String, FuelType> FUELS = folded(Map.ofEntries(
                Map.entry("benzin", FuelType.GASOLINE), Map.entry("gasoline", FuelType.GASOLINE),
                Map.entry("petrol", FuelType.GASOLINE), Map.entry("бензин", FuelType.GASOLINE),
                Map.entry("dizel", FuelType.DIESEL), Map.entry("diesel", FuelType.DIESEL), Map.entry("дизель", FuelType.DIESEL),
                Map.entry("elektrik", FuelType.ELECTRIC), Map.entry("electric", FuelType.ELECTRIC), Map.entry("электро", FuelType.ELECTRIC),
                Map.entry("hibrid", FuelType.HYBRID), Map.entry("hybrid", FuelType.HYBRID), Map.entry("гибрид", FuelType.HYBRID),
                Map.entry("plug-in hibrid", FuelType.PLUG_IN_HYBRID), Map.entry("plug-in hybrid", FuelType.PLUG_IN_HYBRID),
                Map.entry("plug_in_hybrid", FuelType.PLUG_IN_HYBRID), Map.entry("подключаемый гибрид", FuelType.PLUG_IN_HYBRID),
                Map.entry("qaz (lpg)", FuelType.LPG), Map.entry("qaz", FuelType.LPG), Map.entry("lpg", FuelType.LPG),
                Map.entry("газ (lpg)", FuelType.LPG), Map.entry("газ", FuelType.LPG),
                Map.entry("cng", FuelType.CNG)));

        static final Map<String, Transmission> TRANSMISSIONS = folded(Map.ofEntries(
                Map.entry("mexaniki", Transmission.MANUAL), Map.entry("manual", Transmission.MANUAL), Map.entry("механика", Transmission.MANUAL),
                Map.entry("avtomat", Transmission.AUTOMATIC), Map.entry("automatic", Transmission.AUTOMATIC), Map.entry("автомат", Transmission.AUTOMATIC),
                Map.entry("yarıavtomat", Transmission.SEMI_AUTOMATIC), Map.entry("robot", Transmission.SEMI_AUTOMATIC),
                Map.entry("semi-automatic", Transmission.SEMI_AUTOMATIC), Map.entry("semi_automatic", Transmission.SEMI_AUTOMATIC),
                Map.entry("полуавтомат", Transmission.SEMI_AUTOMATIC), Map.entry("робот", Transmission.SEMI_AUTOMATIC),
                Map.entry("variator", Transmission.CVT), Map.entry("cvt", Transmission.CVT), Map.entry("вариатор", Transmission.CVT)));

        static final Map<String, Boolean> YES_NO = folded(Map.of(
                "bəli", true, "beli", true, "he", true, "yes", true, "да", true,
                "xeyr", false, "yox", false, "no", false, "нет", false));

        static Lookups from(VehicleCatalogService catalog) {
            var meta = catalog.meta();
            return new Lookups(
                    names(meta.getColors() == null ? List.of() : meta.getColors().stream().map(c -> c.getName()).toList()),
                    names(meta.getCategories() == null ? List.of() : meta.getCategories().stream().map(c -> c.getName()).toList()),
                    names(meta.getGears() == null ? List.of() : meta.getGears().stream().map(c -> c.getName()).toList()));
        }

        private static Map<String, String> names(List<String> names) {
            Map<String, String> out = new java.util.HashMap<>();
            names.stream().filter(n -> n != null && !n.isBlank()).forEach(n -> out.putIfAbsent(ImportColumn.fold(n), n));
            return out;
        }

        private static <T> Map<String, T> folded(Map<String, T> raw) {
            Map<String, T> out = new java.util.HashMap<>();
            raw.forEach((k, value) -> out.put(ImportColumn.fold(k), value));
            return Map.copyOf(out);
        }
    }
}
