package com.cars.seo;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/seo")
@RequiredArgsConstructor
public class SeoController {

    private final SeoService seoService;

    @GetMapping("/sitemap")
    public ResponseEntity<SitemapResponse> sitemap() {
        return ResponseEntity.ok(seoService.getSitemapEntries());
    }
}
