package com.cars.catalog;

import com.cars.car.CarController;
import com.cars.car.CarResponse;
import com.cars.mobile.MobileCatalogController;
import com.cars.mobile.MobileCatalogDetailResponse;
import com.cars.mobile.MobileCatalogListingResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.web.bind.annotation.RequestParam;

import java.lang.reflect.Method;
import java.lang.reflect.Parameter;
import java.lang.reflect.RecordComponent;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

/**
 * CI audit: web {@link CarController#getCars} and mobile {@link MobileCatalogController#listings}
 * must stay aligned with {@code packages/shared/src/catalog/listings-api-contract.json}.
 * Fails with a readable diff when either side drifts — no manual UI comparison needed.
 */
class CatalogApiParityTest {

    private static JsonNode contract;

    @BeforeAll
    static void loadContract() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        Path path = contractPath();
        assertTrue(Files.isRegularFile(path),
                "Contract file missing at " + path + " — run tests from repo root or backend/");
        contract = mapper.readTree(path.toFile());
    }

    private static Path contractPath() {
        Path cwd = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        Path fromRoot = cwd.resolve("packages/shared/src/catalog/listings-api-contract.json");
        if (Files.isRegularFile(fromRoot)) {
            return fromRoot;
        }
        return cwd.resolve("../packages/shared/src/catalog/listings-api-contract.json").normalize();
    }

    @Test
    void webAndMobileListingsEndpointsExposeSameFilterParams() throws Exception {
        Set<String> expected = jsonStringSet(contract.get("filterParams"));
        Set<String> mobilePagination = jsonStringSet(contract.get("mobilePaginationParams"));
        Set<String> web = requestParamNames(CarController.class, "getCars");
        Set<String> mobile = requestParamNames(MobileCatalogController.class, "listings");

        assertEquals(expected, web, mismatchMessage("CarController.getCars filter params", expected, web));

        Set<String> mobileFilters = new LinkedHashSet<>(mobile);
        mobileFilters.removeAll(mobilePagination);
        assertEquals(expected, mobileFilters,
                mismatchMessage("MobileCatalogController.listings filter params", expected, mobileFilters));
        Set<String> mobileOnlyPagination = new LinkedHashSet<>(mobile);
        mobileOnlyPagination.retainAll(mobilePagination);
        assertEquals(mobilePagination, mobileOnlyPagination,
                "Mobile must expose contract pagination params: " + mobilePagination);
    }

    @Test
    void mobileListingCardDtoMatchesContract() {
        Set<String> expected = jsonStringSet(contract.get("listingCardFields"));
        Set<String> actual = recordComponentNames(MobileCatalogListingResponse.class);
        assertEquals(expected, actual,
                mismatchMessage("MobileCatalogListingResponse fields", expected, actual));
    }

    @Test
    void webCarResponseSupportsAllListingCardFields() {
        Set<String> cardFields = jsonStringSet(contract.get("listingCardFields"));
        Set<String> carGetters = Arrays.stream(CarResponse.class.getDeclaredMethods())
                .filter(m -> m.getName().startsWith("get") && m.getParameterCount() == 0)
                .map(m -> decapitalize(m.getName().substring(3)))
                .collect(Collectors.toCollection(LinkedHashSet::new));

        Set<String> missing = new LinkedHashSet<>(cardFields);
        missing.removeAll(carGetters);
        assertTrue(missing.isEmpty(),
                "CarResponse missing listing-card fields required by contract: " + missing);
    }

    @Test
    void mobileDetailDtoIncludesContractDetailFields() {
        Set<String> detailFields = jsonStringSet(contract.get("detailOnlyFields"));
        Set<String> actual = recordComponentNames(MobileCatalogDetailResponse.class);
        Set<String> missing = new LinkedHashSet<>(detailFields);
        missing.removeAll(actual);
        assertTrue(missing.isEmpty(),
                "MobileCatalogDetailResponse missing detail fields from contract: " + missing);
    }

    @Test
    void mobileDefaultPageSizeMatchesWeb() throws Exception {
        int expected = contract.get("pagination").get("mobileDefaultPageSize").asInt();
        int webExpected = contract.get("pagination").get("webDefaultPageSize").asInt();
        assertEquals(webExpected, expected, "Contract web/mobile page sizes must match");

        Method listings = Arrays.stream(MobileCatalogController.class.getDeclaredMethods())
                .filter(m -> m.getName().equals("listings"))
                .findFirst()
                .orElseThrow();
        int mobileDefault = Arrays.stream(listings.getParameters())
                .filter(p -> "size".equals(p.getName()))
                .findFirst()
                .map(p -> Integer.parseInt(p.getAnnotation(RequestParam.class).defaultValue()))
                .orElseThrow();

        assertEquals(expected, mobileDefault,
                "MobileCatalogController.listings default size must match contract");
    }

    @Test
    void contractDocumentsKnownSortOptions() {
        Set<String> expected = jsonStringSet(contract.get("sortOptions"));
        assertTrue(expected.contains("createdAt,desc"), "Default newest sort must be in contract");
        assertEquals(5, expected.size(), "Update this test if sort whitelist grows");
    }

    private static Set<String> requestParamNames(Class<?> controller, String methodName) throws Exception {
        Method method = Arrays.stream(controller.getDeclaredMethods())
                .filter(m -> m.getName().equals(methodName))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Method not found: " + methodName));

        Set<String> names = new LinkedHashSet<>();
        for (Parameter p : method.getParameters()) {
            RequestParam rp = p.getAnnotation(RequestParam.class);
            if (rp != null) {
                names.add(rp.name().isEmpty() ? p.getName() : rp.name());
            }
        }
        return names;
    }

    private static Set<String> recordComponentNames(Class<?> recordClass) {
        if (!recordClass.isRecord()) {
            fail(recordClass.getSimpleName() + " is not a record");
        }
        return Arrays.stream(recordClass.getRecordComponents())
                .map(RecordComponent::getName)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private static Set<String> jsonStringSet(JsonNode arrayNode) {
        Set<String> out = new LinkedHashSet<>();
        arrayNode.forEach(n -> out.add(n.asText()));
        return out;
    }

    private static String decapitalize(String name) {
        if (name == null || name.isEmpty()) {
            return name;
        }
        return Character.toLowerCase(name.charAt(0)) + name.substring(1);
    }

    private static String mismatchMessage(String label, Set<String> expected, Set<String> actual) {
        Set<String> missing = new LinkedHashSet<>(expected);
        missing.removeAll(actual);
        Set<String> extra = new LinkedHashSet<>(actual);
        extra.removeAll(expected);
        return label + " drift — missing: " + missing + ", extra: " + extra
                + ". Update code or packages/shared/src/catalog/listings-api-contract.json intentionally.";
    }
}
