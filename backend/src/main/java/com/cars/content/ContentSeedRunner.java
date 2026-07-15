package com.cars.content;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ContentSeedRunner implements ApplicationRunner {

    private final ContentPageService contentPageService;

    @Override
    public void run(ApplicationArguments args) {
        try {
            int seeded = contentPageService.seedFromClasspathIfEmpty();
            if (seeded > 0) {
                log.info("CMS seed: inserted {} published content pages from classpath", seeded);
            }
        } catch (Exception e) {
            log.warn("CMS seed skipped: {}", e.getMessage());
        }
    }
}
