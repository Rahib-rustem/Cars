package com.cars.config;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.net.URL;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class S3ConfigTest {

    private static S3Config config(String endpoint, String storageRegion, String storageKey, String storageSecret) {
        S3Config c = new S3Config();
        ReflectionTestUtils.setField(c, "region", "eu-north-1");
        ReflectionTestUtils.setField(c, "accessKey", "AWS_KEY");
        ReflectionTestUtils.setField(c, "secretKey", "AWS_SECRET");
        ReflectionTestUtils.setField(c, "storageEndpoint", endpoint);
        ReflectionTestUtils.setField(c, "storageRegion", storageRegion);
        ReflectionTestUtils.setField(c, "storageAccessKey", storageKey);
        ReflectionTestUtils.setField(c, "storageSecretKey", storageSecret);
        return c;
    }

    private static URL presignPut(S3Config c) {
        try (S3Presigner presigner = c.s3Presigner()) {
            return presigner.presignPutObject(PutObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofMinutes(5))
                    .putObjectRequest(PutObjectRequest.builder()
                            .bucket("avtoline-media").key("uploads/1/a.jpg").build())
                    .build()).url();
        }
    }

    @Test
    void withoutEndpoint_storageStaysOnAwsS3() {
        S3Config c = config("", "", "", "");

        S3Config.StorageSettings s = c.storageSettings();
        assertThat(s.endpoint()).isNull();
        assertThat(s.region()).isEqualTo(Region.EU_NORTH_1);
        assertThat(((StaticCredentialsProvider) s.credentials()).resolveCredentials().accessKeyId())
                .isEqualTo("AWS_KEY");

        URL url = presignPut(c);
        assertThat(url.getHost()).isEqualTo("avtoline-media.s3.eu-north-1.amazonaws.com");
    }

    @Test
    void withR2Endpoint_storageUsesR2EndpointRegionAndOwnKeys() {
        S3Config c = config("https://acc123.r2.cloudflarestorage.com", "auto", "R2_KEY", "R2_SECRET");

        S3Config.StorageSettings s = c.storageSettings();
        assertThat(s.region()).isEqualTo(Region.of("auto"));
        assertThat(((StaticCredentialsProvider) s.credentials()).resolveCredentials().accessKeyId())
                .isEqualTo("R2_KEY");

        URL url = presignPut(c);
        assertThat(url.getHost()).isEqualTo("acc123.r2.cloudflarestorage.com");
        assertThat(url.getPath()).isEqualTo("/avtoline-media/uploads/1/a.jpg");
        assertThat(url.getQuery()).contains("X-Amz-Credential=R2_KEY%2F").contains("%2Fauto%2Fs3%2F");
    }

    @Test
    void withR2Endpoint_snsStillUsesAwsRegion() {
        S3Config c = config("https://acc123.r2.cloudflarestorage.com", "auto", "R2_KEY", "R2_SECRET");

        try (var sns = c.snsClient()) {
            assertThat(sns.serviceClientConfiguration().region()).isEqualTo(Region.EU_NORTH_1);
        }
    }
}
