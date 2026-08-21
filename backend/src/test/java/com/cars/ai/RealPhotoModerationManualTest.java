package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.MediaType;
import com.cars.user.ListingTrust;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

/**
 * Manual, human-read verification against real photos + real OpenAI/Gemini APIs — not part of
 * the normal test suite (no assertions on model output, since that's inherently non-deterministic).
 * Requires OPENAI_API_KEY / GEMINI_API_KEY and the local photo server on :8899
 * (scripts/data/qa-real-photos, `python3 -m http.server 8899`). Run with:
 *   mvn -o test -Dtest=RealPhotoModerationManualTest
 */
@SpringBootTest
@ActiveProfiles("dev")
class RealPhotoModerationManualTest {

    private static final String PHOTOS = "http://localhost:8899";

    @Autowired private OpenAiPolicyFallbackClient openAiPolicyFallbackClient;
    @Autowired private GeminiModerationClient geminiModerationClient;
    @Autowired private ListingModerationService moderationService;
    @Autowired private CarRepository carRepository;
    @Autowired private CarMediaRepository carMediaRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update(
                    "DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update(
                    "DELETE FROM ai_moderation_events WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM ai_usage_log WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    /** UNTRUSTED: an APPROVE decision still lands in PENDING_REVIEW instead of running the
     * auto-publish watermarking step, which needs real S3-backed media — irrelevant to what
     * these tests verify (the moderation decision itself, not publication). */
    private User newUntrustedSeller() {
        User user = userRepository.save(User.builder()
                .email("realphoto-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Real")
                .lastName("PhotoTest")
                .phone("+99455" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .listingTrust(ListingTrust.UNTRUSTED)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    /** TRUSTED: a clean APPROVE runs the real auto-publish path (watermarking etc.) too, not
     * just the moderation decision — this is what a verified seller's submission actually does. */
    private User newTrustedSeller() {
        User user = userRepository.save(User.builder()
                .email("realphoto-trusted-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Real")
                .lastName("TrustedSeller")
                .phone("+99455" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .listingTrust(ListingTrust.TRUSTED)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private Car persistedPendingListing(User seller, String make, String model, Integer year,
                                        String... photoPaths) {
        Car car = carRepository.save(Car.builder()
                .make(make)
                .model(model)
                .year(year)
                .price(BigDecimal.valueOf(15000))
                .mileage(150000)
                .color("Göy")
                .fuelType(FuelType.GASOLINE)
                .transmission(Transmission.AUTOMATIC)
                .condition(CarCondition.USED)
                .location("Bakı")
                .contactPhone("+994551234567")
                .description("Real photo end-to-end test — " + make + " " + model)
                .owner(seller)
                .status(CarStatus.PENDING_REVIEW)
                .isOfficial(false)
                .hasShowroom(false)
                .vinVerified(false)
                .availableByOrder(false)
                .creditAvailable(false)
                .barterPossible(false)
                .hasHit(false)
                .painted(false)
                .forParts(false)
                .build());
        int i = 0;
        for (String path : photoPaths) {
            car.getMedia().add(carMediaRepository.save(CarMedia.builder()
                    .car(car)
                    .url(PHOTOS + path)
                    .s3Key(seller.getId() + "/photos/p" + i + ".jpg")
                    .mediaType(MediaType.IMAGE)
                    .isPrimary(i == 0)
                    .displayOrder(i)
                    .build()));
            i++;
        }
        return car;
    }

    private void reportFinal(String label, Car result) {
        System.out.println("\n### " + label + " — FULL moderateAfterSubmit() RESULT ###");
        System.out.println("status              = " + result.getStatus());
        System.out.println("moderationDecision  = " + result.getModerationDecision());
        System.out.println("moderationProvider  = " + result.getModerationProvider());
        System.out.println("moderationConfidence= " + result.getModerationConfidence());
        System.out.println("rejectionReason     = " + result.getRejectionReason());
    }

    @Test
    void correctBmw320_fullService_endToEnd() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured() && openAiPolicyFallbackClient.isConfigured(),
                "API keys not set");
        User seller = newUntrustedSeller();
        Car car = persistedPendingListing(seller, "BMW", "320", 2009,
                "/10545336-bmw-320/0.jpg", "/10545336-bmw-320/1.jpg", "/10545336-bmw-320/2.jpg",
                "/10545336-bmw-320/3.jpg", "/10545336-bmw-320/4.jpg");

        Car result = moderationService.moderateAfterSubmit(car);
        reportFinal("Correct BMW 320 (real photos, real DB, real APIs)", result);

        assertNotEquals(CarStatus.REJECTED, result.getStatus(),
                "A genuinely correct listing must never be auto-rejected");
    }

    @Test
    void wrongMakeOnRealBmwPhotos_fullService_endToEnd() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured() && openAiPolicyFallbackClient.isConfigured(),
                "API keys not set");
        User seller = newUntrustedSeller();
        // Same real BMW 320 photos, declared as a Mercedes — deliberate mismatch, through the
        // real end-to-end service. Verifies the fix: even a "verified" mismatch must land in
        // PENDING_REVIEW (admin decides), never auto-REJECTED without a human ever looking.
        Car car = persistedPendingListing(seller, "Mercedes-Benz", "C200", 2009,
                "/10545336-bmw-320/0.jpg", "/10545336-bmw-320/1.jpg", "/10545336-bmw-320/2.jpg",
                "/10545336-bmw-320/3.jpg", "/10545336-bmw-320/4.jpg");

        Car result = moderationService.moderateAfterSubmit(car);
        reportFinal("WRONG make (Mercedes claimed, real BMW 320 photos) — real DB, real APIs", result);

        assertEquals(CarStatus.PENDING_REVIEW, result.getStatus(),
                "A disputed brand-mismatch — verified or not — must go to admin review, never auto-REJECTED");
    }

    private static String[] photosFor(String folder, int count) {
        String[] paths = new String[count];
        for (int i = 0; i < count; i++) {
            paths[i] = "/" + folder + "/" + i + ".jpg";
        }
        return paths;
    }

    /** Real turbo.az listings, downloaded locally by scripts/prep-qa-real-photos.py — 6 real
     * cars across 5 brands, 5 and 10 photo counts. See manifest.json for the source URLs. */
    private record RealListing(String make, String model, int year, String folder, int photoCount) {}

    private static final List<RealListing> REAL_LISTINGS = List.of(
            new RealListing("BMW", "320", 2009, "10545336-bmw-320", 5),
            new RealListing("BMW", "535", 2011, "10530694-bmw-535", 5),
            new RealListing("Toyota", "Camry", 2026, "10303294-toyota-camry", 10),
            new RealListing("Ford", "Fiesta", 2015, "10243871-ford-fiesta", 5),
            new RealListing("Chevrolet", "Camaro", 2017, "9471345-chevrolet-camaro", 5),
            new RealListing("Mitsubishi", "Outlander", 2026, "10135944-mitsubishi-outlander", 10)
    );

    @Test
    void statisticalBatch_sixRealBrandsCorrectlyLabeled_fullServicePipeline() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured() && openAiPolicyFallbackClient.isConfigured(),
                "API keys not set");
        int approveViaGemini = 0, approveOrReviewOther = 0, wronglyRejected = 0;
        List<String> lines = new ArrayList<>();

        for (RealListing listing : REAL_LISTINGS) {
            User seller = newUntrustedSeller();
            Car car = persistedPendingListing(seller, listing.make(), listing.model(), listing.year(),
                    photosFor(listing.folder(), listing.photoCount()));
            Car result = moderationService.moderateAfterSubmit(car);

            String line = String.format("%-12s %-10s (%d photos) -> status=%-15s decision=%-8s provider=%-25s confidence=%s",
                    listing.make(), listing.model(), listing.photoCount(),
                    result.getStatus(), result.getModerationDecision(), result.getModerationProvider(),
                    result.getModerationConfidence());
            lines.add(line);
            System.out.println(line);

            if (result.getStatus() == CarStatus.REJECTED) {
                wronglyRejected++;
            } else if ("gemini_flash".equals(result.getModerationProvider())
                    && "APPROVE".equals(result.getModerationDecision())) {
                approveViaGemini++;
            } else {
                approveOrReviewOther++;
            }
        }

        System.out.println("\n### STATISTICAL SUMMARY — " + REAL_LISTINGS.size() + " real, correctly-labeled listings ###");
        System.out.println("Resolved cleanly via cheap Gemini pass : " + approveViaGemini + "/" + REAL_LISTINGS.size());
        System.out.println("Approved/Review via other path         : " + approveOrReviewOther + "/" + REAL_LISTINGS.size());
        System.out.println("WRONGLY auto-rejected (must be 0)      : " + wronglyRejected + "/" + REAL_LISTINGS.size());

        assertEquals(0, wronglyRejected,
                "A correctly-labeled real listing was auto-rejected — see per-case lines above");
    }

    @Test
    void statisticalBatch_threeDeliberateMismatches_acrossDifferentBrands() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured() && openAiPolicyFallbackClient.isConfigured(),
                "API keys not set");
        // (declared make/model, real photos actually belong to a different real car)
        record Mismatch(String declaredMake, String declaredModel, RealListing realPhotosFrom) {}
        List<Mismatch> cases = List.of(
                new Mismatch("Toyota", "Corolla", REAL_LISTINGS.get(0)),   // real BMW 320 photos
                new Mismatch("Chevrolet", "Malibu", REAL_LISTINGS.get(3)), // real Ford Fiesta photos
                new Mismatch("BMW", "X5", REAL_LISTINGS.get(5))            // real Mitsubishi Outlander photos
        );

        int caughtAsReview = 0, wronglyApproved = 0, wronglyHardRejected = 0;
        for (Mismatch m : cases) {
            User seller = newUntrustedSeller();
            Car car = persistedPendingListing(seller, m.declaredMake(), m.declaredModel(), m.realPhotosFrom().year(),
                    photosFor(m.realPhotosFrom().folder(), m.realPhotosFrom().photoCount()));
            Car result = moderationService.moderateAfterSubmit(car);

            System.out.println(String.format(
                    "Declared %s %s but real photos = %s %s -> status=%s decision=%s provider=%s",
                    m.declaredMake(), m.declaredModel(), m.realPhotosFrom().make(), m.realPhotosFrom().model(),
                    result.getStatus(), result.getModerationDecision(), result.getModerationProvider()));

            if (result.getStatus() == CarStatus.REJECTED) {
                wronglyHardRejected++; // the fix means this should never happen for BRAND_MISMATCH
            } else if (result.getStatus() == CarStatus.PENDING_REVIEW
                    && "REVIEW".equals(result.getModerationDecision())) {
                caughtAsReview++;
            } else {
                wronglyApproved++; // the mismatch went completely undetected
            }
        }

        System.out.println("\n### STATISTICAL SUMMARY — " + cases.size() + " deliberate cross-brand mismatches ###");
        System.out.println("Correctly caught -> admin REVIEW      : " + caughtAsReview + "/" + cases.size());
        System.out.println("Wrongly auto-REJECTED (fix broken)    : " + wronglyHardRejected + "/" + cases.size());
        System.out.println("Wrongly APPROVED (mismatch missed)    : " + wronglyApproved + "/" + cases.size());

        assertEquals(0, wronglyHardRejected, "The fix must route disputed mismatches to review, never auto-reject");
    }

    /** 7 real turbo.az listings across 7 different makes, each with >=20 real, non-duplicate
     * photos (fetched by scripts/prep-qa-real-photos-batch2.py — no cap on source photo count,
     * capped here at ListingMediaLimits.MAX_IMAGES=25 to match what a real seller could actually
     * submit). See scripts/data/qa-real-photos-batch2/manifest.json for source URLs. */
    private static final List<RealListing> LARGE_REAL_LISTINGS = List.of(
            new RealListing("BMW", "320", 2009, "10545336-bmw-320", 25),
            new RealListing("Chevrolet", "Camaro", 2017, "9471345-chevrolet-camaro", 25),
            new RealListing("Hyundai", "Palisade", 2023, "10636633-hyundai-palisade", 25),
            new RealListing("Toyota", "Camry", 2026, "10355354-toyota-camry", 24),
            new RealListing("Hyundai", "Sonata", 2011, "10558871-hyundai-sonata", 23),
            new RealListing("Land Rover", "Range Rover", 2023, "10501901-land-rover-range-rover", 21),
            new RealListing("Ford", "Fusion", 2014, "10638328-ford-fusion-north-america", 21),
            new RealListing("Volkswagen", "Polo", 2019, "10626690-volkswagen-polo", 20)
    );

    @Test
    void statisticalBatch_largeRealListings_trustedSellers_fullServicePipeline() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured() && openAiPolicyFallbackClient.isConfigured(),
                "API keys not set");
        int approveViaGemini = 0, approveOrReviewOther = 0, wronglyRejected = 0, autoPublished = 0;
        for (RealListing listing : LARGE_REAL_LISTINGS) {
            User seller = newTrustedSeller();
            Car car = persistedPendingListing(seller, listing.make(), listing.model(), listing.year(),
                    photosFor(listing.folder(), listing.photoCount()));
            Car result = moderationService.moderateAfterSubmit(car);

            String line = String.format(
                    "%-12s %-14s (%d real photos, trusted seller) -> status=%-15s decision=%-8s provider=%-25s confidence=%s",
                    listing.make(), listing.model(), listing.photoCount(),
                    result.getStatus(), result.getModerationDecision(), result.getModerationProvider(),
                    result.getModerationConfidence());
            System.out.println(line);

            if (result.getStatus() == CarStatus.REJECTED) {
                wronglyRejected++;
            } else if (result.getStatus() == CarStatus.ACTIVE) {
                autoPublished++;
            } else if ("gemini_flash".equals(result.getModerationProvider())
                    && "APPROVE".equals(result.getModerationDecision())) {
                approveViaGemini++;
            } else {
                approveOrReviewOther++;
            }
        }

        System.out.println("\n### STATISTICAL SUMMARY — " + LARGE_REAL_LISTINGS.size()
                + " real listings, 7 different makes, >=20 real photos each, trusted sellers ###");
        System.out.println("Auto-published (trusted + clean APPROVE) : " + autoPublished + "/" + LARGE_REAL_LISTINGS.size());
        System.out.println("Resolved cleanly via cheap Gemini pass   : " + approveViaGemini + "/" + LARGE_REAL_LISTINGS.size());
        System.out.println("Approved/Review via other path           : " + approveOrReviewOther + "/" + LARGE_REAL_LISTINGS.size());
        System.out.println("WRONGLY auto-rejected (must be 0)        : " + wronglyRejected + "/" + LARGE_REAL_LISTINGS.size());

        assertEquals(0, wronglyRejected,
                "A correctly-labeled real listing (>=20 real photos, trusted seller) was auto-rejected");
    }

    private Car carWithPhotos(String make, String model, Integer year, String... photoPaths) {
        List<CarMedia> media = new java.util.ArrayList<>();
        int i = 0;
        for (String path : photoPaths) {
            media.add(CarMedia.builder()
                    .url(PHOTOS + path)
                    .mediaType(MediaType.IMAGE)
                    .isPrimary(i == 0)
                    .displayOrder(i)
                    .build());
            i++;
        }
        return Car.builder()
                .id(900000L + i)
                .make(make)
                .model(model)
                .year(year)
                .color("Göy")
                .bodyType("Sedan")
                .description("Real photo test — " + make + " " + model)
                .media(media)
                .build();
    }

    private Car carWithPhotosAndVideo(String make, String model, Integer year,
                                       String videoPath, String... photoPaths) {
        Car car = carWithPhotos(make, model, year, photoPaths);
        car.getMedia().add(CarMedia.builder()
                .url(PHOTOS + videoPath)
                .mediaType(MediaType.VIDEO)
                .isPrimary(false)
                .displayOrder(photoPaths.length)
                .build());
        return car;
    }

    /** Pure cost/token measurement (NOT an accuracy test — photos are real but duplicated to
     * reach 20, and the video is a synthetic slideshow, not a real seller video) for the
     * 1000-listing cost projection: how much does a 20-photo + 1-video listing actually cost
     * through both real cascade stages, at today's contact-sheet-batched architecture? */
    @Test
    void costMeasurement_twentyPhotosPlusVideo_bothStages() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured() && openAiPolicyFallbackClient.isConfigured(),
                "API keys not set");
        String[] photos = new String[20];
        for (int i = 1; i <= 10; i++) {
            photos[i - 1] = String.format("/cost-test-20photos/photo-%02d-a.jpg", i);
            photos[i - 1 + 10] = String.format("/cost-test-20photos/photo-%02d-b.jpg", i);
        }
        Car car = carWithPhotosAndVideo("Toyota", "Camry", 2026, "/cost-test-video.mp4", photos);

        PolicyModerationResult gemini = geminiModerationClient.moderate(car);
        report("COST MEASUREMENT — Gemini (20 photos + 1 video)", gemini);

        PolicyModerationResult gpt = openAiPolicyFallbackClient.moderate(car);
        report("COST MEASUREMENT — GPT vision primary (20 photos + 1 video)", gpt);

        System.out.println("\n### COMBINED (worst case: both stages run) ###");
        java.math.BigDecimal combined = (gemini.costUsd() == null ? java.math.BigDecimal.ZERO : gemini.costUsd())
                .add(gpt.costUsd() == null ? java.math.BigDecimal.ZERO : gpt.costUsd());
        System.out.println("combinedCostUsd = " + combined);
    }

    private Car carWithAbsolutePhotoUrls(String make, String model, Integer year, String... photoUrls) {
        List<CarMedia> media = new java.util.ArrayList<>();
        int i = 0;
        for (String url : photoUrls) {
            media.add(CarMedia.builder()
                    .url(url)
                    .mediaType(MediaType.IMAGE)
                    .isPrimary(i == 0)
                    .displayOrder(i)
                    .build());
            i++;
        }
        return Car.builder()
                .id(910000L + i)
                .make(make)
                .model(model)
                .year(year)
                .color("Göy")
                .bodyType("Sedan")
                .description("Watermark regression test — " + make + " " + model)
                .media(media)
                .build();
    }

    private void report(String label, PolicyModerationResult r) {
        System.out.println("\n=== " + label + " ===");
        System.out.println("provider     = " + r.provider());
        System.out.println("available    = " + r.available());
        System.out.println("decision     = " + r.decision());
        System.out.println("confidence   = " + r.confidence());
        System.out.println("reasonCodes  = " + r.reasonCodes());
        System.out.println("userMessageAz= " + r.userMessageAz());
        System.out.println("costUsd      = " + r.costUsd());
        System.out.println("tokensIn/Out = " + r.tokensIn() + "/" + r.tokensOut());
        System.out.println("latencyMs    = " + r.latencyMs());
    }

    @Test
    void correctBmw320_gptVision_shouldApprove() {
        Assumptions.assumeTrue(openAiPolicyFallbackClient.isConfigured(), "OPENAI_API_KEY not set");
        Car car = carWithPhotos("BMW", "320",
                2009,
                "/10545336-bmw-320/0.jpg", "/10545336-bmw-320/1.jpg", "/10545336-bmw-320/2.jpg",
                "/10545336-bmw-320/3.jpg", "/10545336-bmw-320/4.jpg");
        report("GPT vision — correct BMW 320 (real photos)", openAiPolicyFallbackClient.moderate(car));
    }

    @Test
    void wrongMakeOnRealBmwPhotos_gptVision_shouldRejectBrandMismatch() {
        Assumptions.assumeTrue(openAiPolicyFallbackClient.isConfigured(), "OPENAI_API_KEY not set");
        // Same real BMW 320 photos, but declared as a Mercedes — deliberate mismatch.
        Car car = carWithPhotos("Mercedes-Benz", "C200",
                2009,
                "/10545336-bmw-320/0.jpg", "/10545336-bmw-320/1.jpg", "/10545336-bmw-320/2.jpg",
                "/10545336-bmw-320/3.jpg", "/10545336-bmw-320/4.jpg");
        report("GPT vision — WRONG make (Mercedes claimed, real BMW 320 photos)",
                openAiPolicyFallbackClient.moderate(car));
    }

    @Test
    void correctToyotaCamry_gptVision_shouldApprove() {
        Assumptions.assumeTrue(openAiPolicyFallbackClient.isConfigured(), "OPENAI_API_KEY not set");
        Car car = carWithPhotos("Toyota", "Camry", 2026,
                "/10303294-toyota-camry/0.jpg", "/10303294-toyota-camry/1.jpg",
                "/10303294-toyota-camry/2.jpg", "/10303294-toyota-camry/3.jpg",
                "/10303294-toyota-camry/4.jpg", "/10303294-toyota-camry/5.jpg",
                "/10303294-toyota-camry/6.jpg", "/10303294-toyota-camry/7.jpg",
                "/10303294-toyota-camry/8.jpg", "/10303294-toyota-camry/9.jpg");
        report("GPT vision — correct Toyota Camry (real photos, 10 images)",
                openAiPolicyFallbackClient.moderate(car));
    }

    /** Verifies the strengthened WATERMARK instruction against turbo.az's OWN watermark
     * (source photos still carrying turbo.az's overlay, before our upload pipeline ever
     * touches them) — a real gap the user caught: Gemini had been approving these with
     * confidence=1.000 and zero reason codes despite an obvious "TURBO.AZ" text overlay. */
    @Test
    void turboAzWatermarkedSourcePhotos_gemini_shouldRejectWatermark() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured(), "GEMINI_API_KEY not set");
        Car car = carWithAbsolutePhotoUrls("BMW", "320", 2009,
                "https://turbo.azstatic.com/uploads/full/2026%2F07%2F14%2F17%2F17%2F30%2F686e98d8-e8eb-4500-978f-17fca4a37dba%2F3039_M8p9TShN2JIodPOaBJejkg.jpg",
                "https://turbo.azstatic.com/uploads/full/2026%2F07%2F14%2F17%2F17%2F30%2Fb9f6f7df-06ce-4374-8f43-02661d820007%2F55078_lQEZGNtUBZ-UAB-Y_jUk7g.jpg",
                "https://turbo.azstatic.com/uploads/full/2026%2F07%2F14%2F17%2F17%2F30%2Fc43287e5-992b-4464-88f8-96475ed0b2b6%2F55363_gvI-W5lDR7q3-zvU1__1Wg.jpg",
                "https://turbo.azstatic.com/uploads/full/2026%2F07%2F14%2F17%2F17%2F31%2F45caa372-ff3e-4790-8eef-fe4fdbb872b3%2F60054_mUmfARXm-58CrVFTsIf9gA.jpg",
                "https://turbo.azstatic.com/uploads/full/2026%2F07%2F14%2F17%2F17%2F31%2F542898aa-ce1a-4164-8509-10e2fafa7fc0%2F55164_tXIWSPUbYudfnn1aBjlD5Q.jpg");
        report("Gemini — turbo.az-watermarked source photos (strengthened prompt)",
                geminiModerationClient.moderate(car));
    }

    @Test
    void correctBmw320_gemini_shouldApprove() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured(), "GEMINI_API_KEY not set");
        Car car = carWithPhotos("BMW", "320", 2009,
                "/10545336-bmw-320/0.jpg", "/10545336-bmw-320/1.jpg", "/10545336-bmw-320/2.jpg",
                "/10545336-bmw-320/3.jpg", "/10545336-bmw-320/4.jpg");
        report("Gemini flash — correct BMW 320 (real photos)", geminiModerationClient.moderate(car));
    }

    /** Mirrors ListingModerationService's exact cascade (Gemini first, GPT only escalates when
     * Gemini isn't a clean ≥0.95/zero-code APPROVE) — the real production decision path, not
     * one component in isolation. */
    private boolean isCleanHighConfidenceApproval(PolicyModerationResult r) {
        return r != null && r.available() && r.decision() == com.cars.ai.ModerationDecision.APPROVE
                && r.confidence() != null
                && r.confidence().compareTo(new java.math.BigDecimal("0.95")) >= 0
                && (r.reasonCodes() == null || r.reasonCodes().isEmpty());
    }

    @Test
    void correctBmw320_fullCascade_realProductionPath() {
        Assumptions.assumeTrue(geminiModerationClient.isConfigured() && openAiPolicyFallbackClient.isConfigured(),
                "API keys not set");
        Car car = carWithPhotos("BMW", "320", 2009,
                "/10545336-bmw-320/0.jpg", "/10545336-bmw-320/1.jpg", "/10545336-bmw-320/2.jpg",
                "/10545336-bmw-320/3.jpg", "/10545336-bmw-320/4.jpg");

        PolicyModerationResult gemini = geminiModerationClient.moderate(car);
        report("FULL CASCADE step 1/2 — Gemini (correct BMW 320)", gemini);

        if (isCleanHighConfidenceApproval(gemini)) {
            System.out.println("\n>>> Gemini clean-approved — GPT is NEVER called. FINAL: "
                    + gemini.decision() + " (this is what production actually returns)");
        } else {
            PolicyModerationResult gpt = openAiPolicyFallbackClient.moderate(car);
            report("FULL CASCADE step 2/2 — Gemini uncertain, GPT escalation (correct BMW 320)", gpt);
            System.out.println("\n>>> FINAL production decision: " + gpt.decision());
        }
    }
}
