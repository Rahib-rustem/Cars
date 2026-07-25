package com.cars.content;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.regex.Pattern;
import lombok.extern.slf4j.Slf4j;

/**
 * Legacy product name "Cars.az" may still exist in older CMS JSON until V32 migrates rows.
 * While the showroom program is paused, never serve diler/dealer/дилер lexicon in public CMS JSON.
 */
@Slf4j
final class ContentBrandCopy {

    private ContentBrandCopy() {}

    private static final Pattern DEALERS_EMAIL =
            Pattern.compile("dealers@[a-z0-9.-]+", Pattern.CASE_INSENSITIVE);

    static JsonNode rebrand(JsonNode content, ObjectMapper objectMapper) {
        if (content == null || content.isNull()) {
            return content;
        }
        String text = content.toString();
        String lower = text.toLowerCase();
        boolean needsBrand = lower.contains("cars.az")
                || lower.contains("support@avtoline.az")
                || lower.contains("abuse@avtoline.az");
        boolean needsDealerScrub = lower.contains("diler")
                || lower.contains("dealer")
                || lower.contains("дилер");
        if (!needsBrand && !needsDealerScrub) {
            return content;
        }
        // Temporary support inbox until @avtoline.az mail is provisioned.
        String next = text
                .replace("support@avtoline.az", "support.avtoline@gmail.com")
                .replace("support@cars.az", "support.avtoline@gmail.com")
                .replace("abuse@avtoline.az", "support.avtoline@gmail.com")
                .replace("abuse@cars.az", "support.avtoline@gmail.com")
                .replace("dealers@cars.az", "support.avtoline@gmail.com")
                .replace("dealers@avtoline.az", "support.avtoline@gmail.com")
                .replace("Support@cars.az", "support.avtoline@gmail.com")
                .replace("Cars.az", "Avtoline")
                .replace("cars.az", "Avtoline")
                .replace("CARS.AZ", "Avtoline");

        next = DEALERS_EMAIL.matcher(next).replaceAll("support.avtoline@gmail.com");
        next = scrubDealerLexicon(next);

        try {
            return objectMapper.readTree(next);
        } catch (Exception e) {
            log.warn("Failed to rebrand CMS content JSON: {}", e.getMessage());
            return content;
        }
    }

    /** Phrase-first, then word forms — mirrors packages/shared scrubPausedDealerCopy. */
    private static String scrubDealerLexicon(String text) {
        return text
                .replace("Satıcılar və dilerlər", "Satıcılar")
                .replace("satıcılar və dilerlər", "satıcılar")
                .replace("For sellers & dealers", "For sellers")
                .replace("Для продавцов и дилеров", "Для продавцов")
                .replace("Dilerlər və salonlar", "Satıcılar")
                .replace("Dealers and salons", "Sellers")
                .replace("Diler və salon bələdçisi", "Biznes bələdçisi")
                .replace("Dealer & salon guide", "Business guide")
                .replace("Dealer Guide", "Business Guide")
                .replace("diler qeydiyyatı", "biznes qeydiyyatı")
                .replace("Dealer registration", "Business registration")
                .replace("Diler sualları", "Biznes sualları")
                .replace("Dealer questions", "Business questions")
                .replace("Diler səviyyələri", "Biznes səviyyələri")
                .replace("Dealer tiers", "Account tiers")
                .replace("Adi diler", "Adi satıcı")
                .replace("adi diler", "adi satıcı")
                .replace("Regular dealer", "Regular seller")
                .replace("regular dealer", "regular seller")
                .replace("Обычный дилер", "Обычный продавец")
                .replace("обычный дилер", "обычный продавец")
                .replace("Diler doğrulaması", "Biznes dəstəyi")
                .replace("Diler doğulaması", "Biznes dəstəyi")
                .replace("Dealer verification", "Business support")
                .replace("Верификация дилеров", "Бизнес-поддержка")
                .replace("верификация дилеров", "бизнес-поддержка")
                .replace("və ya diler", "və ya biznes hesabı")
                .replace("or dealer", "or business account")
                .replace("или дилер", "или бизнес-аккаунт")
                .replace("dilerlər isə", "biznes hesabları isə")
                .replace("dilerlər", "biznes hesabları")
                .replace("Dilerlər", "Biznes hesabları")
                .replace("(dealers)", "(business accounts)")
                .replace("(дилеры)", "(бизнес-аккаунты)")
                .replace("dealers via", "business accounts via")
                .replace("дилеров", "продавцов")
                .replace("дилерам", "продавцам")
                .replace("дилеры", "бизнес-аккаунты")
                .replace("Дилеры", "Бизнес-аккаунты")
                .replace("dealers", "business accounts")
                .replace("Dealers", "Business accounts")
                .replace("diler", "satıcı")
                .replace("Diler", "Satıcı")
                .replace("dealer", "seller")
                .replace("Dealer", "Seller")
                .replace("дилер", "продавец")
                .replace("Дилер", "Продавец");
    }
}
