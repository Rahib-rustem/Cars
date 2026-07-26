package com.cars.common;

import org.owasp.html.HtmlPolicyBuilder;
import org.owasp.html.PolicyFactory;

/**
 * Sanitize listing / rich-text HTML before persist. Keep in sync with frontend ALLOWED_TAGS.
 */
public final class ListingHtmlSanitizer {

    private static final PolicyFactory POLICY = new HtmlPolicyBuilder()
            .allowElements(
                    "p", "br", "strong", "b", "em", "i", "u",
                    "h2", "h3", "ul", "ol", "li", "a", "span"
            )
            .allowAttributes("href", "target", "rel").onElements("a")
            .allowAttributes("class", "data-icon").onElements("span")
            .allowAttributes("class").globally()
            .allowStandardUrlProtocols()
            .requireRelNofollowOnLinks()
            .toFactory();

    private ListingHtmlSanitizer() {}

    public static String sanitize(String html) {
        if (html == null || html.isBlank()) {
            return html;
        }
        return POLICY.sanitize(html);
    }
}
