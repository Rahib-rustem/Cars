package com.cars.media;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Local-mode end-to-end coverage for OrphanedMediaCleanupJob. Deliberately points the job at a
 * throwaway @TempDir, never at the real {@code app.media.local.storage-path} this test profile
 * would otherwise default to: that path is also what a real local dev server uses, and its
 * files are checked for "is this referenced?" against this test's own isolated Testcontainers
 * database — a real dev upload that's genuinely referenced in the REAL dev database would look
 * unreferenced here (wrong database) and get deleted if this job ever pointed at that shared
 * path from a test. Redirecting to a tempdir removes that risk entirely rather than relying on
 * grace-period timing to avoid it.
 */
@SpringBootTest
class OrphanedMediaCleanupJobTest {

    @Autowired private OrphanedMediaCleanupJob job;
    @Autowired private CarRepository carRepository;
    @Autowired private CarMediaRepository carMediaRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @TempDir Path storage;

    private final List<Long> createdCarIds = new ArrayList<>();

    @BeforeEach
    void pointJobAtIsolatedTempDir() {
        ReflectionTestUtils.setField(job, "localStoragePath", storage.toString());
        ReflectionTestUtils.setField(job, "awsEnabled", false);
    }

    @AfterEach
    void resetJobDefaults() {
        ReflectionTestUtils.setField(job, "enabled", false);
        ReflectionTestUtils.setField(job, "dryRun", true);
        ReflectionTestUtils.setField(job, "graceHours", 48);
        for (Long carId : createdCarIds) {
            jdbcTemplate.update("DELETE FROM car_media WHERE car_id = ?", carId);
            jdbcTemplate.update("DELETE FROM cars WHERE id = ?", carId);
        }
        createdCarIds.clear();
    }

    private Path writeFile(String relativeKey, Instant lastModified) throws IOException {
        Path p = storage.resolve(relativeKey).normalize();
        Files.createDirectories(p.getParent());
        Files.write(p, new byte[]{1, 2, 3});
        Files.setLastModifiedTime(p, FileTime.from(lastModified));
        return p;
    }

    private Car newCar() {
        Car car = carRepository.save(Car.builder()
                .make("Toyota").model("Corolla").year(2020)
                .price(BigDecimal.valueOf(10000)).mileage(1000)
                .fuelType(FuelType.GASOLINE).transmission(Transmission.MANUAL)
                .condition(CarCondition.USED).color("Ağ")
                .status(CarStatus.ACTIVE)
                .isOfficial(false).hasShowroom(false).vinVerified(false)
                .availableByOrder(false).creditAvailable(false).barterPossible(false)
                .hasHit(false).painted(false).forParts(false)
                .build());
        createdCarIds.add(car.getId());
        return car;
    }

    @Test
    void disabled_touchesNothing_evenForOldUnreferencedFiles() throws Exception {
        ReflectionTestUtils.setField(job, "enabled", false);
        String key = "700001/photos/" + System.nanoTime() + ".jpg";
        Path file = writeFile(key, Instant.now().minus(Duration.ofHours(72)));

        job.run();

        assertTrue(Files.exists(file), "disabled job must not scan or delete anything");
    }

    @Test
    void enabledDryRun_findsButNeverDeletes_oldUnreferencedFile() throws Exception {
        ReflectionTestUtils.setField(job, "enabled", true);
        ReflectionTestUtils.setField(job, "dryRun", true);
        ReflectionTestUtils.setField(job, "graceHours", 48);
        String key = "700002/photos/" + System.nanoTime() + ".jpg";
        Path file = writeFile(key, Instant.now().minus(Duration.ofHours(72)));

        job.run();

        assertTrue(Files.exists(file), "dry-run must never delete, even a genuine orphan candidate");
    }

    @Test
    void enabledLive_deletesOldUnreferencedFile() throws Exception {
        ReflectionTestUtils.setField(job, "enabled", true);
        ReflectionTestUtils.setField(job, "dryRun", false);
        ReflectionTestUtils.setField(job, "graceHours", 48);
        String key = "700003/photos/" + System.nanoTime() + ".jpg";
        Path file = writeFile(key, Instant.now().minus(Duration.ofHours(72)));

        job.run();

        assertFalse(Files.exists(file), "an old, unreferenced presign-flow file must be deleted");
    }

    @Test
    void enabledLive_keepsRecentUnreferencedFile_stillWithinGracePeriod() throws Exception {
        ReflectionTestUtils.setField(job, "enabled", true);
        ReflectionTestUtils.setField(job, "dryRun", false);
        ReflectionTestUtils.setField(job, "graceHours", 48);
        String key = "700004/photos/" + System.nanoTime() + ".jpg";
        Path file = writeFile(key, Instant.now().minus(Duration.ofHours(1)));

        job.run();

        assertTrue(Files.exists(file), "a 1-hour-old upload could still be mid-flow — must survive");
    }

    @Test
    void enabledLive_keepsOldFile_thatIsActuallyReferenced() throws Exception {
        ReflectionTestUtils.setField(job, "enabled", true);
        ReflectionTestUtils.setField(job, "dryRun", false);
        ReflectionTestUtils.setField(job, "graceHours", 48);
        Car car = newCar();
        String key = "700005/photos/" + System.nanoTime() + ".jpg";
        Path file = writeFile(key, Instant.now().minus(Duration.ofHours(72)));
        carMediaRepository.save(CarMedia.builder()
                .url("http://localhost:8080/media/files/" + key)
                .s3Key(key).mediaType(MediaType.IMAGE).car(car).build());

        job.run();

        assertTrue(Files.exists(file), "a file referenced by a real CarMedia row must never be deleted");
    }

    @Test
    void enabledLive_neverTouchesLegacyCarsPath_evenIfOldAndLooksOrphaned() throws Exception {
        ReflectionTestUtils.setField(job, "enabled", true);
        ReflectionTestUtils.setField(job, "dryRun", false);
        ReflectionTestUtils.setField(job, "graceHours", 48);
        // Legacy multipart-upload shape ("cars/{carId}/{file}"), not the presign-flow
        // ("{userId}/photos|videos|documents/{file}") shape this job is scoped to.
        Path file = writeFile("cars/12345/old-legacy.jpg", Instant.now().minus(Duration.ofDays(30)));

        job.run();

        assertTrue(Files.exists(file), "legacy cars/{carId}/{file} keys are never candidates, referenced or not");
    }

    @Test
    void enabledLive_multipleFiles_onlyDeletesTheOrphanedOne() throws Exception {
        ReflectionTestUtils.setField(job, "enabled", true);
        ReflectionTestUtils.setField(job, "dryRun", false);
        ReflectionTestUtils.setField(job, "graceHours", 48);
        Instant old = Instant.now().minus(Duration.ofHours(72));

        Car car = newCar();
        String referencedKey = "700006/photos/" + System.nanoTime() + "-ref.jpg";
        Path referencedFile = writeFile(referencedKey, old);
        carMediaRepository.save(CarMedia.builder()
                .url("http://localhost:8080/media/files/" + referencedKey)
                .s3Key(referencedKey).mediaType(MediaType.IMAGE).car(car).build());

        String orphanKey = "700006/photos/" + System.nanoTime() + "-orphan.jpg";
        Path orphanFile = writeFile(orphanKey, old);

        String recentKey = "700006/photos/" + System.nanoTime() + "-recent.jpg";
        Path recentFile = writeFile(recentKey, Instant.now().minus(Duration.ofMinutes(10)));

        job.run();

        assertTrue(Files.exists(referencedFile), "referenced file must survive");
        assertFalse(Files.exists(orphanFile), "old unreferenced file must be deleted");
        assertTrue(Files.exists(recentFile), "recent file must survive the grace period");
    }
}
