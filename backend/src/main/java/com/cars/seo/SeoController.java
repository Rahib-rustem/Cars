package com.cars.seo;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.seo.dto.SeoHubsResponse;
import com.cars.seo.dto.SeoLandingEntry;
import com.cars.seo.dto.SeoLandingsResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/seo")
@RequiredArgsConstructor
public class SeoController {

    private final SeoService seoService;

    @GetMapping("/sitemap")
    public ResponseEntity<SitemapResponse> sitemap() {
        return ResponseEntity.ok(seoService.getSitemapEntries());
    }

    @GetMapping("/landings")
    public ResponseEntity<SeoLandingsResponse> landings() {
        return ResponseEntity.ok(seoService.getLandings());
    }

    @GetMapping("/hubs")
    public ResponseEntity<SeoHubsResponse> hubs() {
        return ResponseEntity.ok(seoService.getPopularHubs());
    }

    @GetMapping("/hubs/make/{makeSlug}")
    public ResponseEntity<SeoLandingEntry> makeHub(@PathVariable String makeSlug) {
        return ResponseEntity.ok(seoService.resolveMakeHub(makeSlug)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND, "make", makeSlug)));
    }

    /** Model hubs of one make. The literal segment wins over {modelSlug} in Spring's
     * pattern ranking, so this does not shadow the model hub endpoint below. */
    @GetMapping("/hubs/make/{makeSlug}/models")
    public ResponseEntity<List<SeoLandingEntry>> makeModels(@PathVariable String makeSlug) {
        return ResponseEntity.ok(seoService.getModelsForMake(makeSlug));
    }

    @GetMapping("/hubs/make/{makeSlug}/{modelSlug}")
    public ResponseEntity<SeoLandingEntry> modelHub(
            @PathVariable String makeSlug,
            @PathVariable String modelSlug
    ) {
        return ResponseEntity.ok(seoService.resolveModelHub(makeSlug, modelSlug)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND, "model", makeSlug + "/" + modelSlug)));
    }

    /** Year hubs of one make + model. The literal segment wins over {year} in Spring's
     * pattern ranking, so this does not shadow the year hub endpoint below. */
    @GetMapping("/hubs/make/{makeSlug}/{modelSlug}/years")
    public ResponseEntity<List<SeoLandingEntry>> modelYears(
            @PathVariable String makeSlug,
            @PathVariable String modelSlug
    ) {
        return ResponseEntity.ok(seoService.getYearsForModel(makeSlug, modelSlug));
    }

    @GetMapping("/hubs/make/{makeSlug}/{modelSlug}/{year}")
    public ResponseEntity<SeoLandingEntry> yearHub(
            @PathVariable String makeSlug,
            @PathVariable String modelSlug,
            @PathVariable String year
    ) {
        return ResponseEntity.ok(seoService.resolveYearHub(makeSlug, modelSlug, year)
                .orElseThrow(() -> ApiErrors.notFound(
                        ErrorCode.RESOURCE_NOT_FOUND, "year", makeSlug + "/" + modelSlug + "/" + year)));
    }

    @GetMapping("/hubs/city/{citySlug}")
    public ResponseEntity<SeoLandingEntry> cityHub(@PathVariable String citySlug) {
        return ResponseEntity.ok(seoService.resolveCityHub(citySlug)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.RESOURCE_NOT_FOUND, "city", citySlug)));
    }

    /** City × make × model intersection hub (e.g. "Chevrolet Equinox Bakıda"). */
    @GetMapping("/hubs/city/{citySlug}/make/{makeSlug}/{modelSlug}")
    public ResponseEntity<SeoLandingEntry> cityModelHub(
            @PathVariable String citySlug,
            @PathVariable String makeSlug,
            @PathVariable String modelSlug
    ) {
        return ResponseEntity.ok(seoService.resolveCityModelHub(citySlug, makeSlug, modelSlug)
                .orElseThrow(() -> ApiErrors.notFound(
                        ErrorCode.RESOURCE_NOT_FOUND, "cityModel", citySlug + "/" + makeSlug + "/" + modelSlug)));
    }
}
