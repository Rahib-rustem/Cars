package com.cars.content;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The showroom program went live (PUBLIC_SHOWROOM_PROGRAM_ENABLED=true) but the sitemap builder
 * still hardcoded an exclusion for 'dealers-help' from when the program was paused — this pinned
 * down that regression so a future pause/resume doesn't silently reintroduce it.
 */
@SpringBootTest
class ContentPageServiceTest {

    @Autowired private ContentPageService contentPageService;

    @Test
    void sitemapEntries_includesDealersHelp_nowThatTheShowroomProgramIsLive() {
        var entries = contentPageService.sitemapEntries();

        assertTrue(entries.stream().anyMatch(e -> "dealers-help".equals(e.pageId())),
                "the seeded, published dealers-help page must appear in the sitemap");
    }

    @Test
    void sitemapEntries_omitImporterHelp_pageWasRetired() {
        var entries = contentPageService.sitemapEntries();

        assertTrue(entries.stream().noneMatch(e -> "importer-help".equals(e.pageId())),
                "importer-help was retired with the single-type Avtosalon model — it must not appear in the sitemap");
    }
}
