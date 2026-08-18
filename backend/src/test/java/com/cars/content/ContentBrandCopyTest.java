package com.cars.content;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Pure-function coverage for {@link ContentBrandCopy#rebrand} — previously untested. This runs
 * on every CMS page read (ContentPageService#toResponse), so a regression here would leak the
 * legacy "Cars.az" name or paused-program dealer lexicon straight to the public site.
 */
class ContentBrandCopyTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    private JsonNode content(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    @Test
    void nullContent_returnsNull() {
        assertNull(ContentBrandCopy.rebrand(null, objectMapper));
    }

    @Test
    void contentWithNoBrandOrDealerMentions_returnedUnchanged() {
        JsonNode input = content("{\"type\":\"legal\",\"meta\":{\"title\":\"FAQ\"}}");

        JsonNode result = ContentBrandCopy.rebrand(input, objectMapper);

        assertEquals(input, result);
    }

    @Test
    void legacyProductName_rebrandedToAvtoline() {
        JsonNode input = content("{\"body\":\"Welcome to Cars.az, the best site.\"}");

        JsonNode result = ContentBrandCopy.rebrand(input, objectMapper);

        String text = result.toString();
        assertTrue(text.contains("Avtoline"));
        assertFalse(text.toLowerCase().contains("cars.az"));
    }

    @Test
    void abuseEmail_rewrittenToComplaintsAddress() {
        JsonNode input = content("{\"body\":\"Report abuse to abuse@avtoline.az\"}");

        JsonNode result = ContentBrandCopy.rebrand(input, objectMapper);

        assertTrue(result.toString().contains("complaints@avtoline.az"));
        assertFalse(result.toString().contains("abuse@avtoline.az"));
    }

    @Test
    void anyDealersEmailAddress_rewrittenToSupport() {
        JsonNode input = content("{\"body\":\"Contact dealers@someoldvendor.com for details.\"}");

        JsonNode result = ContentBrandCopy.rebrand(input, objectMapper);

        assertTrue(result.toString().contains("support@avtoline.az"));
        assertFalse(result.toString().contains("dealers@someoldvendor.com"));
    }

    @Test
    void dealerLexicon_scrubbedInAllThreeLocales() {
        JsonNode input = content("""
                {
                  "az": "Dilerlər və salonlar üçün diler qeydiyyatı",
                  "en": "Dealers and salons - Dealer registration",
                  "ru": "Для продавцов и дилеров - верификация дилеров"
                }
                """);

        String text = ContentBrandCopy.rebrand(input, objectMapper).toString();

        assertFalse(text.contains("Diler"), "AZ dealer-lexicon must be scrubbed: " + text);
        assertFalse(text.toLowerCase().contains("dealer"), "EN dealer-lexicon must be scrubbed: " + text);
        assertFalse(text.contains("дилер"), "RU dealer-lexicon must be scrubbed: " + text);
    }

    @Test
    void phraseLevelReplacement_takesPriorityOverGenericWordForm() {
        // "Dealers and salons" has its own full-phrase mapping ("Sellers") distinct from the
        // generic word-level "Dealers" -> "Business accounts" mapping later in the chain.
        JsonNode input = content("{\"title\":\"Dealers and salons\"}");

        String text = ContentBrandCopy.rebrand(input, objectMapper).toString();

        assertTrue(text.contains("Sellers"), "expected the phrase-level mapping to win: " + text);
        assertFalse(text.contains("Business accounts and salons"));
    }
}
