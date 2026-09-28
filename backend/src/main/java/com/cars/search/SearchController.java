package com.cars.search;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    /** Public, unauthenticated — same trust level as browsing the catalog itself. */
    @GetMapping("/suggest")
    public ResponseEntity<List<SearchSuggestion>> suggest(@RequestParam(defaultValue = "") String q) {
        return ResponseEntity.ok(searchService.suggest(q));
    }
}
