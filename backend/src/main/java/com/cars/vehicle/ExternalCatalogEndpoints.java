package com.cars.vehicle;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Base URL + path helpers for the optional live external catalog API.
 * Host comes from config only — not hardcoded in client classes.
 */
@Component
public class ExternalCatalogEndpoints {

    private final String baseUrl;

    public ExternalCatalogEndpoints(
            @Value("${app.vehicle-catalog.external.base-url:}") String baseUrl
    ) {
        this.baseUrl = baseUrl == null ? "" : baseUrl.replaceAll("/+$", "");
    }

    public boolean isConfigured() {
        return !baseUrl.isBlank();
    }

    public String propertiesMakesUrl() {
        return baseUrl + "/api/v2/properties?property=make";
    }

    public String makeModelsUrl(String makeId) {
        return baseUrl + "/api/v2/makes/" + makeId + "/models";
    }

    public String autosUrl() {
        return baseUrl + "/api/v2/autos";
    }

    public String autosReferer() {
        return baseUrl + "/autos";
    }

    public String newListingReferer() {
        return baseUrl + "/autos/new";
    }
}
