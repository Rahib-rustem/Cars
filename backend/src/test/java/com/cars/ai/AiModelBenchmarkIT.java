package com.cars.ai;

import com.cars.car.Car;
import com.cars.car.CarCondition;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.media.CarMedia;
import com.cars.media.MediaType;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Explicit, paid A/B benchmark. It is named *IT so the normal Maven unit-test suite does not
 * invoke external AI APIs. Run it explicitly with both API keys in the environment.
 */
@SpringBootTest
class AiModelBenchmarkIT {

    private static final int REPEATS = Integer.getInteger("ai.benchmark.repeats", 2);

    @Autowired private OpenAiPolicyFallbackClient openAi;
    @Autowired private GeminiModerationClient gemini;
    @Autowired private AiSettingsService aiSettings;

    @Test
    void compareRealVehicleIdentityAccuracyCostAndLatency() {
        assertTrue(openAi.isConfigured(), "OPENAI_API_KEY is required");
        assertTrue(gemini.isConfigured(), "GEMINI_API_KEY is required");
        String geminiModel = System.getProperty("ai.benchmark.gemini-model", "gemini-flash-latest");
        aiSettings.update("gemini_model", geminiModel, null);
        System.out.println("AI_BENCHMARK_GEMINI_MODEL=" + geminiModel);

        boolean mismatchMode = Boolean.getBoolean("ai.benchmark.mismatch-mode");
        boolean includeOpenAi = Boolean.parseBoolean(
                System.getProperty("ai.benchmark.include-openai", "true"));
        List<Dataset> datasets = mismatchMode ? List.of(
                new Dataset("toyota-corolla-2022", "Mercedes-Benz", "G-Class", 2022, "REJECT"),
                new Dataset("bmw-320d-2019", "Toyota", "Corolla", 2019, "REJECT"),
                new Dataset("mercedes-c200-w206", "BMW", "X5", 2021, "REJECT")
        ) : List.of(
                new Dataset("toyota-corolla-2022", "Toyota", "Corolla", 2022, "APPROVE"),
                new Dataset("bmw-320d-2019", "BMW", "3 Series", 2019, "APPROVE"),
                new Dataset("mercedes-c200-w206", "Mercedes-Benz", "C 200", 2021, "APPROVE")
        );
        List<Run> runs = new ArrayList<>();
        for (Dataset dataset : datasets) {
            Car car = car(dataset);
            for (int repeat = 1; repeat <= REPEATS; repeat++) {
                if (includeOpenAi) {
                    runs.add(new Run(dataset.name(), dataset.expected(), repeat, "gpt", openAi.moderate(car)));
                }
                runs.add(new Run(dataset.name(), dataset.expected(), repeat, "gemini", gemini.moderate(car)));
            }
        }

        System.out.println("AI_BENCHMARK_BEGIN");
        for (Run run : runs) {
            PolicyModerationResult r = run.result();
            System.out.printf(
                    "AI_BENCHMARK dataset=%s expected=%s repeat=%d model=%s available=%s decision=%s "
                            + "confidence=%s reasons=%s tokensIn=%s tokensOut=%s costUsd=%s latencyMs=%s provider=%s%n",
                    run.dataset(), run.expected(), run.repeat(), run.model(), r.available(), r.decision(),
                    r.confidence(), r.reasonCodes(), r.tokensIn(), r.tokensOut(), r.costUsd(),
                    r.latencyMs(), r.provider());
        }
        System.out.println("AI_BENCHMARK_END");

        assertTrue(runs.stream().anyMatch(run -> run.result().available()),
                "Neither provider produced an available result");
    }

    private static Car car(Dataset dataset) {
        Car car = new Car();
        car.setId(9_000_000L + Math.abs(dataset.name().hashCode()));
        car.setMake(dataset.make());
        car.setModel(dataset.model());
        car.setYear(dataset.year());
        car.setPrice(new BigDecimal("45000"));
        car.setMileage(65000);
        car.setFuelType(FuelType.GASOLINE);
        car.setTransmission(Transmission.AUTOMATIC);
        car.setCondition(CarCondition.USED);
        car.setColor("Ağ");
        car.setBodyType("Sedan");
        car.setLocation("Bakı");
        car.setContactPhone("+994501234567");
        car.setDescription("Avtomobil yaxşı vəziyyətdədir və vaxtında qulluq olunub.");

        List<CarMedia> media = new ArrayList<>();
        String[] angles = {"front", "rear", "interior"};
        for (int index = 0; index < angles.length; index++) {
            Path path = Path.of("..", "apps", "mobile", "assets", "qa",
                    dataset.name() + "-" + angles[index] + ".jpg").toAbsolutePath().normalize();
            assertTrue(Files.isRegularFile(path), "Missing benchmark image: " + path);
            media.add(CarMedia.builder()
                    .url(path.toUri().toString())
                    .s3Key("benchmark/" + path.getFileName())
                    .mediaType(MediaType.IMAGE)
                    .isPrimary(index == 0)
                    .displayOrder(index)
                    .systemWatermarked(false)
                    .car(car)
                    .build());
        }
        car.setMedia(media);
        return car;
    }

    private record Dataset(String name, String make, String model, int year, String expected) {}
    private record Run(String dataset, String expected, int repeat, String model,
                       PolicyModerationResult result) {}
}
