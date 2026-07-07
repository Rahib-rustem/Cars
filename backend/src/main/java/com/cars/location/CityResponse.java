package com.cars.location;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CityResponse {
    private Long id;
    private String name;
    private String slug;

    public static CityResponse from(City city, String locale) {
        String name = switch (locale == null ? "az" : locale.toLowerCase()) {
            case "en" -> city.getNameEn();
            case "ru" -> city.getNameRu();
            default -> city.getNameAz();
        };
        return CityResponse.builder()
                .id(city.getId())
                .name(name)
                .slug(city.getSlug())
                .build();
    }
}
