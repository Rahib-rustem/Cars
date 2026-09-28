package com.cars.search;

import com.cars.car.CarRepository;
import com.cars.common.SlugService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Typo-tolerant make/model search, fully local (Postgres pg_trgm — see V93 migration), no
 * external AI/API call. Deliberately scoped to make+model matching only: free-text intent
 * understanding ("ucuz ailəvi maşın") was explicitly ruled out in favor of staying independent
 * of any third-party AI service.
 */
@Service
@RequiredArgsConstructor
public class SearchService {

    private static final int MIN_QUERY_LENGTH = 2;
    private static final int MAX_MAKE_SUGGESTIONS = 3;
    private static final int MAX_MODEL_SUGGESTIONS = 5;

    private final CarRepository carRepository;
    private final SlugService slugService;

    @Transactional(readOnly = true)
    public List<SearchSuggestion> suggest(String rawQuery) {
        String q = rawQuery == null ? "" : rawQuery.trim();
        if (q.length() < MIN_QUERY_LENGTH) {
            return List.of();
        }
        String normalized = q.toLowerCase(Locale.ROOT);

        List<SearchSuggestion> makes = new ArrayList<>();
        for (Object[] row : carRepository.searchMakesFuzzy(normalized, MAX_MAKE_SUGGESTIONS)) {
            String makeName = (String) row[0];
            long count = ((Number) row[1]).longValue();
            makes.add(SearchSuggestion.make(makeName, slugService.toSlug(makeName), count));
        }

        List<SearchSuggestion> models = new ArrayList<>();
        for (Object[] row : carRepository.searchModelsFuzzy(normalized, MAX_MODEL_SUGGESTIONS)) {
            String makeName = (String) row[0];
            String modelName = (String) row[1];
            long count = ((Number) row[2]).longValue();
            models.add(SearchSuggestion.model(
                    makeName, slugService.toSlug(makeName), modelName, slugService.toSlug(modelName), count));
        }

        // Makes first (broadest match a short query usually means), then models — each capped
        // independently so a query with many make hits doesn't crowd out model suggestions.
        List<SearchSuggestion> combined = new ArrayList<>(makes);
        combined.addAll(models);
        return combined;
    }
}
