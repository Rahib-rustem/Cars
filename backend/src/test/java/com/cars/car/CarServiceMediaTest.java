package com.cars.car;

import com.cars.media.CarMedia;
import com.cars.media.CarMediaRepository;
import com.cars.media.MediaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Regression coverage for watermark idempotency: editing a listing and resubmitting its
 * existing (unchanged) photo URLs must not re-stamp them — only genuinely new photo URLs
 * should be watermarked. See CarService#replaceMedia, which passes a listing's prior photo
 * URLs into attachMedia as alreadyWatermarkedUrls.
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
                null, null, null, null,
                carMediaRepository, mediaService, null, null, null, null, null, null
        );
        when(carMediaRepository.save(any(CarMedia.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void attachMedia_skipsWatermarkForAlreadyWatermarkedUrls() {
        Car car = Car.builder().id(1L).build();
        String existingUrl = "http://localhost:8080/media/files/1/photos/existing.jpg";
        String newUrl = "http://localhost:8080/media/files/1/photos/new.jpg";

        carService.attachMedia(car, List.of(existingUrl, newUrl), null, Set.of(existingUrl));

        verify(mediaService, never()).watermarkImage(existingUrl);
        verify(mediaService, times(1)).watermarkImage(newUrl);
    }

    @Test
    void attachMedia_watermarksEveryUrlOnFreshCreate() {
        Car car = Car.builder().id(2L).build();
        String urlA = "http://localhost:8080/media/files/2/photos/a.jpg";
        String urlB = "http://localhost:8080/media/files/2/photos/b.jpg";

        carService.attachMedia(car, List.of(urlA, urlB), null, Set.of());

        verify(mediaService, times(1)).watermarkImage(urlA);
        verify(mediaService, times(1)).watermarkImage(urlB);
    }
}
