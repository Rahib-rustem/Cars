package com.cars.mobile;

import com.cars.search.SearchService;
import com.cars.search.SearchSuggestion;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Same typo-tolerant make/model search as the public web app (SearchService, pg_trgm-backed) —
 * a thin mobile-v1 wrapper so the Flutter client gets its own versioned contract entry, per this
 * package's convention (MobileCatalogController etc.), rather than sharing the web-facing
 * /api/search route directly. */
@RestController
@RequestMapping("/api/mobile/v1/search")
@RequiredArgsConstructor
public class MobileSearchController {

    private final SearchService searchService;

    @GetMapping("/suggest")
    public ResponseEntity<List<SearchSuggestion>> suggest(@RequestParam(defaultValue = "") String q) {
        return ResponseEntity.ok(searchService.suggest(q));
    }
}
