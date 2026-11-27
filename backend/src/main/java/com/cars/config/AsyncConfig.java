package com.cars.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.task.TaskExecutor;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
public class AsyncConfig {

    @Bean(name = "moderationExecutor")
    public TaskExecutor moderationExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("listing-moderation-");
        executor.initialize();
        return executor;
    }

    /** Public-site cache revalidation (FrontendRevalidateClient). Its own small pool so a slow or
     * unreachable frontend can only back up these calls — never moderation or an admin request.
     * A full queue drops the call (logged by FrontendRevalidateService); the 60 s page fallback
     * still refreshes the page. */
    @Bean(name = "revalidateExecutor")
    public TaskExecutor revalidateExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(500);
        executor.setThreadNamePrefix("frontend-revalidate-");
        executor.initialize();
        return executor;
    }

    /** Deliberately separate from moderationExecutor and capped at 1-2 concurrent jobs — video
     * encoding is CPU-heavy (seconds to tens of seconds per clip, unlike the I/O-bound AI calls
     * and light image resizes moderationExecutor otherwise handles), so sharing that pool would
     * let a couple of concurrent video uploads starve moderation/watermark work behind them. */
    @Bean(name = "videoCompressionExecutor")
    public TaskExecutor videoCompressionExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("video-compress-");
        executor.initialize();
        return executor;
    }
}
