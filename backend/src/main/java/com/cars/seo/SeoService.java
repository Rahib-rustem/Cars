package com.cars.seo;

import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.dealer.DealerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SeoService {

    private final CarRepository carRepository;
    private final DealerRepository dealerRepository;

    @Transactional(readOnly = true)
    public SitemapResponse getSitemapEntries() {
        List<SitemapEntryDto> cars = carRepository.findSitemapEntries(CarStatus.ACTIVE).stream()
                .map(row -> SitemapEntryDto.builder()
                        .path("/cars/" + row[0])
                        .lastModified((LocalDateTime) row[1])
                        .build())
                .toList();

        List<SitemapEntryDto> dealers = dealerRepository.findSitemapEntries().stream()
                .map(row -> {
                    String slug = (String) row[0];
                    Long id = (Long) row[1];
                    LocalDateTime updated = (LocalDateTime) row[2];
                    String path = slug != null ? "/dealers/" + slug : "/dealers/" + id;
                    return SitemapEntryDto.builder()
                            .path(path)
                            .lastModified(updated)
                            .build();
                })
                .toList();

        return SitemapResponse.builder()
                .cars(cars)
                .dealers(dealers)
                .build();
    }
}
