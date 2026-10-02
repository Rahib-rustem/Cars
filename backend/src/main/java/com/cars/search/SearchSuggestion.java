package com.cars.search;

/** One smart-search suggestion — either a make (modelName null) or a make+model combo,
 * always backed by real, currently-active listings (count is the real number of matches,
 * never estimated), linking straight to the corresponding SEO hub page. */
public record SearchSuggestion(
        String makeName,
        String modelName,
        String label,
        String path,
        long count
) {
    public static SearchSuggestion make(String makeName, String makeSlug, long count) {
        return new SearchSuggestion(makeName, null, makeName, "/elanlar/marka/" + makeSlug, count);
    }

    public static SearchSuggestion model(
            String makeName, String makeSlug, String modelName, String modelSlug, long count
    ) {
        return new SearchSuggestion(
                makeName, modelName, makeName + " " + modelName,
                "/elanlar/marka/" + makeSlug + "/" + modelSlug, count
        );
    }
}
