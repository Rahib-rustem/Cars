package com.cars.car;

import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.MediaImageProbe;
import com.cars.media.MediaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Regression coverage for watermark provenance. Attach keeps new photos original for AI
 * moderation and carries the trusted system-watermarked flag only for unchanged URLs.
 */
class CarServiceMediaTest {

    private MediaService mediaService;
    private CarMediaRepository carMediaRepository;
    private CarService carService;

    @BeforeEach
    void setUp() {
        mediaService = mock(MediaService.class);
        carMediaRepository = mock(CarMediaRepository.class);
        carService = new CarService(
                null, null, null,
                carMediaRepository, mediaService, null, null, null, null, null, null, null, null, null, null, null
        );
        when(carMediaRepository.save(any(CarMedia.class))).thenAnswer(inv -> inv.getArgument(0));
        when(mediaService.probeDimensions(any())).thenReturn(new MediaImageProbe.Dimensions(800, 600));
    }

    @Test
    void attachMedia_carriesSystemWatermarkProvenanceForUnchangedUrlOnly() {
        Car car = Car.builder().id(1L).owner(com.cars.user.User.builder().id(1L).build()).build();
        String existingUrl = "http://localhost:8080/media/files/1/photos/existing.jpg";
        String newUrl = "http://localhost:8080/media/files/1/photos/new.jpg";
        CarMedia existingMedia = CarMedia.builder().url(existingUrl).width(400).height(300)
                .systemWatermarked(true).build();

        carService.attachMedia(car, List.of(existingUrl, newUrl), null, List.of(), Map.of(existingUrl, existingMedia));

        assertTrue(car.getMedia().get(0).isSystemWatermarked());
        assertFalse(car.getMedia().get(1).isSystemWatermarked());
        verify(mediaService, never()).watermarkImageAsync(any());
    }

    @Test
    void attachMedia_keepsEveryFreshUrlOriginalForModeration() {
        Car car = Car.builder().id(2L).owner(com.cars.user.User.builder().id(1L).build()).build();
        String urlA = "http://localhost:8080/media/files/2/photos/a.jpg";
        String urlB = "http://localhost:8080/media/files/2/photos/b.jpg";

        carService.attachMedia(car, List.of(urlA, urlB), null, List.of(), Map.of());

        assertTrue(car.getMedia().stream().noneMatch(CarMedia::isSystemWatermarked));
        verify(mediaService, never()).watermarkImageAsync(any());
    }

    @Test
    void attachMedia_usesProvidedDimensionsInsteadOfProbing() {
        Car car = Car.builder().id(3L).owner(com.cars.user.User.builder().id(1L).build()).build();
        String url = "http://localhost:8080/media/files/3/photos/a.jpg";

        carService.attachMedia(
                car, List.of(url), null,
                List.of(new CreateCarRequest.ImageDimension(url, 1280, 960)), Map.of());

        verify(mediaService, never()).probeDimensions(url);
        verify(mediaService, never()).watermarkImageAsync(any());
    }
}
