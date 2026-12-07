package com.cars.config;

import com.cars.admin.AdminPermissionService;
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

    private static final String KNOWN_INSECURE_JWT_DEFAULT =
            "c2VjcmV0LWtleS1mb3ItY2Fycy1zYWxlcy1wbGF0Zm9ybS0yMDI2LXZlcnktbG9uZy1zZWNyZXQ=";

    private final ObjectProvider<SnsClient> snsClient;
    private final AdminPermissionService adminPermissionService;
    private final boolean strict;
    private final boolean smsEnabled;
    private final boolean awsEnabled;
    private final String s3Bucket;
    private final String storageEndpoint;
    private final String mediaCdnBaseUrl;
    private final boolean redisEnabled;
    private final String redisHost;
    private final String jwtSecret;
    private final String adminBootstrapSecret;

    public ProdLaunchGuard(
            ObjectProvider<SnsClient> snsClient,
            AdminPermissionService adminPermissionService,
            @Value("${app.launch.strict:true}") boolean strict,
            @Value("${app.sms.enabled:false}") boolean smsEnabled,
            @Value("${app.aws.enabled:false}") boolean awsEnabled,
            @Value("${app.aws.s3.bucket-name:}") String s3Bucket,
            @Value("${app.storage.s3.endpoint:}") String storageEndpoint,
            @Value("${app.media.cdn-base-url:}") String mediaCdnBaseUrl,
            @Value("${app.redis.enabled:false}") boolean redisEnabled,
            @Value("${spring.data.redis.host:localhost}") String redisHost,
            @Value("${app.jwt.secret:}") String jwtSecret,
            @Value("${app.admin.bootstrap-secret:}") String adminBootstrapSecret
    ) {
        this.snsClient = snsClient;
        this.adminPermissionService = adminPermissionService;
        this.strict = strict;
        this.smsEnabled = smsEnabled;
        this.awsEnabled = awsEnabled;
        this.s3Bucket = s3Bucket;
        this.storageEndpoint = storageEndpoint;
        this.mediaCdnBaseUrl = mediaCdnBaseUrl;
        this.redisEnabled = redisEnabled;
        this.redisHost = redisHost;
        this.jwtSecret = jwtSecret;
        this.adminBootstrapSecret = adminBootstrapSecret;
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
        if (storageEndpoint != null && !storageEndpoint.isBlank()
                && (mediaCdnBaseUrl == null || mediaCdnBaseUrl.isBlank())) {
            problems.add("S3_ENDPOINT is set (e.g. R2) but MEDIA_CDN_BASE_URL is empty — new media URLs would point at amazonaws.com");
        }
        if (redisEnabled && isLocalRedisHost(redisHost)) {
            problems.add("REDIS_ENABLED=true but REDIS_HOST is localhost/empty — set ElastiCache endpoint");
        }
        if (jwtSecret == null || jwtSecret.isBlank()) {
            problems.add("JWT_SECRET is empty — set a strong unique secret");
        } else if (KNOWN_INSECURE_JWT_DEFAULT.equals(jwtSecret.trim())) {
            problems.add("JWT_SECRET still uses the known development default — rotate it");
        }
        if (!adminPermissionService.hasAnyAdmin()
                && (adminBootstrapSecret == null || adminBootstrapSecret.isBlank())) {
            problems.add(
                    "No admin exists and ADMIN_BOOTSTRAP_SECRET is empty — set a secret to create the first admin");
        }

        if (problems.isEmpty()) {
            log.info("Prod launch checks passed (SMS, SNS, S3, Redis host, JWT, admin bootstrap)");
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
