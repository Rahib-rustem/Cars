package com.cars.content;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ContentSeedRunner implements ApplicationRunner {

    private final ContentPageService contentPageService;

    /**
     * Default safe mode: apply classpath seed to CMS only when seed fingerprint changed.
     * Same JAR / unchanged seed → no DB writes on restart.
     */
    @Value("${cars.content.sync-seed-when-changed:true}")
    private boolean syncSeedWhenChanged;

    /**
     * Emergency force overwrite (ignores fingerprint). Prefer leaving this false;
     * use admin POST /api/admin/content/sync-seed?force=true instead.
     */
    @Value("${cars.content.resync-seed:false}")
    private boolean forceResyncSeed;

    @Override
    public void run(ApplicationArguments args) {
        try {
            int seeded = contentPageService.seedFromClasspathIfEmpty();
            if (seeded > 0) {
                log.info("CMS seed: inserted {} missing content pages from classpath", seeded);
            }

            if (forceResyncSeed) {
                int updated = contentPageService.resyncPublishedFromClasspath();
                log.warn(
                        "CMS seed FORCE resync: updated {} pages — set cars.content.resync-seed=false (use sync-seed-when-changed instead)",
                        updated
                );
                return;
            }

            if (syncSeedWhenChanged) {
                int updated = contentPageService.syncPublishedFromClasspathIfSeedChanged();
                if (updated > 0) {
                    log.info("CMS seed sync: classpath changed — updated {} published pages", updated);
                } else {
                    log.debug("CMS seed sync: fingerprint unchanged — skipped");
                }
            }
        } catch (Exception e) {
            log.warn("CMS seed skipped: {}", e.getMessage());
        }
    }
}
