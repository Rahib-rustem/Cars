package com.cars.media;

import com.cars.common.ratelimit.RateLimitStore;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Caps anonymous (not-yet-signed-in) media activity per client IP — the userId-keyed
 * MediaPresignRateLimiter doesn't apply here since there is no user yet. Two things share this
 * one limiter, both counted together: minting a draft (/media/draft) and each presign/confirm
 * call made under one. A real listing's media (up to 25 photos + 1 video) comfortably fits
 * under the default window; abuse from one IP spinning up many drafts or hammering one doesn't.
 */
@Component
@RequiredArgsConstructor
public class MediaDraftRateLimiter {

    private static final String KEY_PREFIX = "rl:media-draft-ip:";

    private final RateLimitStore store;

    @Value("${app.media.draft.ip-max:60}")
    private int max;

    @Value("${app.media.draft.ip-window-minutes:60}")
    private int windowMinutes;

    public boolean isBlocked(String clientIp) {
        return store.getCount(key(clientIp), window()) >= max;
    }

    public void recordActivity(String clientIp) {
        store.increment(key(clientIp), window());
    }

    private Duration window() {
        return Duration.ofMinutes(windowMinutes);
    }

    private static String key(String clientIp) {
        String ip = clientIp == null ? "" : clientIp.trim();
        return KEY_PREFIX + ip;
    }
}
