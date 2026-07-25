package com.cars.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.sns.SnsClient;

import java.util.ArrayList;
import java.util.List;

/**
 * Fail fast in production when buyer OTP / media deps are misconfigured.
 * Override with LAUNCH_STRICT=false only for emergency boots (not for real traffic).
 */
@Component
@Profile("prod")
@Order(0)
public class ProdLaunchGuard implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ProdLaunchGuard.class);

    private final ObjectProvider<SnsClient> snsClient;
    private final boolean strict;
    private final boolean smsEnabled;
    private final boolean awsEnabled;
    private final String s3Bucket;
    private final boolean redisEnabled;
    private final String redisHost;

    public ProdLaunchGuard(
            ObjectProvider<SnsClient> snsClient,
            @Value("${app.launch.strict:true}") boolean strict,
            @Value("${app.sms.enabled:false}") boolean smsEnabled,
            @Value("${app.aws.enabled:false}") boolean awsEnabled,
            @Value("${app.aws.s3.bucket-name:}") String s3Bucket,
            @Value("${app.redis.enabled:false}") boolean redisEnabled,
            @Value("${spring.data.redis.host:localhost}") String redisHost
    ) {
        this.snsClient = snsClient;
        this.strict = strict;
        this.smsEnabled = smsEnabled;
        this.awsEnabled = awsEnabled;
        this.s3Bucket = s3Bucket;
        this.redisEnabled = redisEnabled;
        this.redisHost = redisHost;
    }

    @Override
    public void run(ApplicationArguments args) {
        List<String> problems = new ArrayList<>();

        if (!smsEnabled) {
            problems.add("SMS_ENABLED=false — buyer OTP login and publish verification cannot deliver codes");
        }
        if (!awsEnabled) {
            problems.add("AWS_ENABLED=false — SNS/S3 beans are not created");
        }
        if (snsClient.getIfAvailable() == null) {
            problems.add("SnsClient bean missing — OTP SMS cannot send (enable AWS + credentials)");
        }
        if (s3Bucket == null || s3Bucket.isBlank()) {
            problems.add("AWS_S3_BUCKET is empty — listing photo uploads will fail");
        }
        if (redisEnabled && isLocalRedisHost(redisHost)) {
            problems.add("REDIS_ENABLED=true but REDIS_HOST is localhost/empty — set ElastiCache endpoint");
        }

        if (problems.isEmpty()) {
            log.info("Prod launch checks passed (SMS, SNS, S3, Redis host)");
            return;
        }

        String message = "Prod launch checks failed:\n - " + String.join("\n - ", problems);
        if (strict) {
            throw new IllegalStateException(message + "\nSet LAUNCH_STRICT=false only for emergency boot.");
        }
        log.error(message);
    }

    private static boolean isLocalRedisHost(String host) {
        if (host == null || host.isBlank()) return true;
        String h = host.trim().toLowerCase();
        return "localhost".equals(h) || "127.0.0.1".equals(h) || "::1".equals(h);
    }
}
