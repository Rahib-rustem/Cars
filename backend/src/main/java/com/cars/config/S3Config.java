package com.cars.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.sns.SnsClient;

import java.net.URI;

/**
 * AWS clients. Media storage (S3Client / S3Presigner) can point at any S3-compatible service —
 * e.g. Cloudflare R2 — through {@code app.storage.s3.*}, independently of SNS, which keeps using
 * the {@code app.aws.*} region and credentials. With {@code app.storage.s3.endpoint} empty,
 * storage is plain AWS S3 exactly as before.
 */
@Configuration
@ConditionalOnProperty(name = "app.aws.enabled", havingValue = "true")
public class S3Config {

    @Value("${app.aws.region}")
    private String region;

    @Value("${app.aws.access-key:}")
    private String accessKey;

    @Value("${app.aws.secret-key:}")
    private String secretKey;

    /** S3-compatible endpoint, e.g. https://&lt;account-id&gt;.r2.cloudflarestorage.com. Empty = AWS S3. */
    @Value("${app.storage.s3.endpoint:}")
    private String storageEndpoint;

    /** Signing region for the storage endpoint ("auto" for R2). Empty = app.aws.region. */
    @Value("${app.storage.s3.region:}")
    private String storageRegion;

    /** Storage-only credentials (R2 keys differ from AWS keys). Empty = app.aws credentials. */
    @Value("${app.storage.s3.access-key:}")
    private String storageAccessKey;

    @Value("${app.storage.s3.secret-key:}")
    private String storageSecretKey;

    @Bean
    public S3Client s3Client() {
        StorageSettings s = storageSettings();
        var builder = S3Client.builder()
                .region(s.region())
                .credentialsProvider(s.credentials());
        if (s.endpoint() != null) {
            builder.endpointOverride(s.endpoint())
                    .serviceConfiguration(pathStyle());
        }
        return builder.build();
    }

    @Bean
    public S3Presigner s3Presigner() {
        StorageSettings s = storageSettings();
        var builder = S3Presigner.builder()
                .region(s.region())
                .credentialsProvider(s.credentials());
        if (s.endpoint() != null) {
            builder.endpointOverride(s.endpoint())
                    .serviceConfiguration(pathStyle());
        }
        return builder.build();
    }

    @Bean
    public SnsClient snsClient() {
        return SnsClient.builder()
                .region(Region.of(region))
                .credentialsProvider(credentials(accessKey, secretKey))
                .build();
    }

    StorageSettings storageSettings() {
        URI endpoint = isBlank(storageEndpoint) ? null : URI.create(storageEndpoint.trim());
        String effectiveRegion = isBlank(storageRegion) ? region : storageRegion.trim();
        boolean ownKeys = !isBlank(storageAccessKey) && !isBlank(storageSecretKey);
        return new StorageSettings(
                endpoint,
                Region.of(effectiveRegion),
                ownKeys ? credentials(storageAccessKey, storageSecretKey) : credentials(accessKey, secretKey));
    }

    record StorageSettings(URI endpoint, Region region, AwsCredentialsProvider credentials) {}

    /** Path-style (endpoint/bucket/key) works on every S3-compatible service, R2 included. */
    private static S3Configuration pathStyle() {
        return S3Configuration.builder().pathStyleAccessEnabled(true).build();
    }

    private static AwsCredentialsProvider credentials(String key, String secret) {
        if (!isBlank(key) && !isBlank(secret)) {
            return StaticCredentialsProvider.create(AwsBasicCredentials.create(key, secret));
        }
        return DefaultCredentialsProvider.create();
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
